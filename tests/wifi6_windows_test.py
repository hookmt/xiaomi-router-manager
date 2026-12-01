import unittest, urllib.error, urllib.parse, tempfile
from pathlib import Path
from unittest.mock import patch
from miwifi_core import MiWiFiClient

class Wifi6Compatibility(unittest.TestCase):
 def client(self, model):
  c=MiWiFiClient('192.0.2.1'); c.stok='test-token'; c.connected=True
  c.init_info={'hardware':model, **({'features':{}} if model in ('RC06','RN02') else {})}
  return c
 def test_six_models_nat_names_and_read_fallback(self):
  for model in ('RA72','R3600','RA82','RB01','RC06','RN02'):
   with self.subTest(model=model):
    c=self.client(model); expected='xqsystem' if model in ('RC06','RN02') else 'xqnetwork'
    self.assertTrue(c.resolve_model_name(model).startswith(('Xiaomi','Redmi')))
    self.assertEqual(c._nat_namespaces()[0],expected)
    calls=[]
    def request(endpoint,method='GET',data=None,**kw):
     calls.append(endpoint)
     return {'code':404} if len(calls)==1 else {'code':0,'list':[]}
    c.api_request=request
    self.assertEqual(c._nat_request('portforward?ftype=1')['code'],0)
    self.assertEqual(len(calls),2)
 def test_no_retry_after_ambiguous_write_failure(self):
  c=self.client('RA72');calls=[]
  def request(endpoint,method='GET',data=None,**kw): calls.append(endpoint); raise TimeoutError('ambiguous')
  c.api_request=request
  with self.assertRaises(TimeoutError): c._nat_request('add_redirect','POST',{'sport':12})
  self.assertEqual(len(calls),1)
 def test_no_retry_after_router_error_or_timeout(self):
  for method,args in [('set_ddns_switch',(1,1)),('delete_ddns',(1,))]:
   c=self.client('RA72');calls=[]
   def request(endpoint,method='GET',data=None,**kw):calls.append(endpoint);return {'code':7}
   c.api_request=request
   self.assertEqual(getattr(c,method)(*args)['code'],7)
   self.assertEqual(len(calls),1)
  c=self.client('RA72');calls=[]
  def request(endpoint,method='GET',data=None,**kw):calls.append(endpoint);raise TimeoutError()
  c.api_request=request
  with self.assertRaises(TimeoutError):c.add_ddns(service='no-ip.com')
  self.assertEqual(len(calls),1)
 def test_no_apply_on_rejected_nat_write(self):
  c=self.client('RA72');calls=[]
  def request(endpoint,method='GET',data=None,**kw):calls.append(endpoint);return {'code':3}
  c.api_request=request
  self.assertEqual(c.add_port_redirect('n','192.0.2.2',100,100)['code'],3)
  self.assertEqual(len(calls),1)
 def test_nat_read_failure_is_not_empty_success(self):
  c=self.client('RA72');c.get_port_forward_single=lambda:{'error':'timeout','list':[]};c.get_port_forward_range=lambda:{'code':0,'list':[]};c.get_dmz=lambda:{'code':0};c.get_upnp=lambda:{'code':0}
  result=c.get_port_forward()
  self.assertNotEqual(result.get('code'),0)
  self.assertNotIn('single',result)
 def test_nat_force_and_edit_ddns_timeout(self):
  c=self.client('RA72');calls=[]
  def request(endpoint,method='GET',data=None,**kw):calls.append((endpoint,method,data));return {'code':0}
  c.api_request=request
  c.add_port_redirect('n','192.0.2.2',100,100,force=1)
  self.assertEqual(calls[0][2]['force'],'1')
  calls.clear();c.add_range_redirect('n','192.0.2.2',100,110)
  self.assertNotIn('force',calls[0][2])
  calls.clear()
  def timeout(*args,**kw):calls.append(args);raise TimeoutError()
  c.api_request=timeout
  with self.assertRaises(TimeoutError):c.edit_ddns(1,{'domain':'example.invalid'})
  self.assertEqual(len(calls),1)
 def test_numeric_ddns_id_not_reused_across_firmware(self):
  for model in ('RA72','RC06'):
   c=self.client(model);calls=[]
   def missing(*args,**kwargs):
    calls.append(args[0]);raise urllib.error.HTTPError('http://example.invalid',404,'missing',{},None)
   c.api_request=missing
   with self.assertRaises(ValueError):c.add_ddns({'id':1})
   self.assertEqual(len(calls),1)
 def test_cross_generation_ddns_restore(self):
  for target,source,provider,expected in [('RC06',{'hardware':'RA72'},'no-ip.com',2),('RA72',{'hardware':'RC06','features':{}},'oray.com',2)]:
   c=self.client(target);calls=[]
   def request(endpoint,method='GET',data=None,**kw):calls.append((endpoint,method,data));return {'code':0}
   c.api_request=request
   snapshot={'init_info':source,'ddns':{'list':[{'id':1,'servicename':provider,'enabled':0,'domain':'example.invalid','username':'test','password':'test'}]}}
   result=c.restore_selective_snapshot(snapshot,{'ddns':True})
   self.assertEqual(result['errors'],[])
   endpoint,method,payload=calls[0]
   actual=payload['id'] if payload else urllib.parse.parse_qs(urllib.parse.urlsplit(endpoint).query)['id'][0]
   self.assertEqual(int(actual),expected)
   enabled=payload['enable'] if payload else urllib.parse.parse_qs(urllib.parse.urlsplit(endpoint).query)['enable'][0]
   self.assertEqual(str(enabled),'0')
  for source in ({'hardware':'RA72'},{'hardware':'RC06','features':{}},None):
   c=self.client('RA72');calls=[];c.api_request=lambda *args,**kw:calls.append(args) or {'code':0}
   result=c.restore_selective_snapshot({'init_info':source,'ddns':{'list':[{'id':1,'domain':'example.invalid'}]}},{'ddns':True})
   self.assertTrue(result['errors']);self.assertEqual(calls,[])
  for item in ({'servicename':'no-ip.com','domain':'example.invalid','enabled':0,'username':'test'}, {'servicename':'no-ip.com','domain':'example.invalid','enabled':0,'password':'test'}):
   c=self.client('RA72');calls=[];c.api_request=lambda *args,**kw:calls.append(args) or {'code':0}
   result=c.restore_selective_snapshot({'ddns':{'list':[item]}},{'ddns':True})
   self.assertTrue(result['errors']);self.assertEqual(calls,[])
 def test_gateway_probe_hides_child_console(self):
  from unittest.mock import Mock
  import subprocess
  with patch('miwifi_core.subprocess.run',return_value=Mock(stdout='Default Gateway . . . : 192.0.2.1')) as run:
   self.assertEqual(MiWiFiClient.discover_gateway(),'192.0.2.1')
   self.assertEqual(run.call_args.kwargs['stdin'],subprocess.DEVNULL)
   self.assertEqual(run.call_args.kwargs['creationflags'],getattr(subprocess,'CREATE_NO_WINDOW',0))
 def test_password_change_requires_explicit_mode(self):
  c=self.client('RA72');calls=[];c.api_request=lambda *args,**kw:calls.append(args) or {'code':0}
  with patch('miwifi_core.HAVE_CRYPTO',True):
   for info in ({},{'hardware':'RA72'},{'newEncryptMode':3}):
    c.init_info=info
    self.assertEqual(c.set_router_password('old','new')['code'],-3)
   self.assertEqual(calls,[])
 def test_nat_apply_unconfirmed_does_not_repeat_write(self):
  c=self.client('RA72');calls=[]
  def request(endpoint,method='GET',data=None,**kw):
   calls.append(endpoint)
   if 'redirect_apply' in endpoint:raise TimeoutError()
   return {'code':0}
  c.api_request=request
  with self.assertRaisesRegex(RuntimeError,'Router przyjął zmianę NAT'):
   c.add_port_redirect('n','192.0.2.2',100,100)
  self.assertEqual(len(calls),2)
 def test_ddns_legacy_ids_and_modern(self):
  for model in ('RA72','R3600','RA82','RB01','RC06','RN02'):
   for name in ('no-ip.com','oray.com','3322.org','dyndns.com'):
    with self.subTest(model=model,provider=name):
     c=self.client(model); calls=[]
     def request(endpoint,method='GET',data=None,**kw): calls.append((endpoint,method,data)); return {'code':0}
     c.api_request=request;c.add_ddns(service=name,domain='example.invalid',username='test',password='test')
     ep,method,data=calls[0]
     if model in ('RC06','RN02'):
      self.assertEqual((ep,method),('api/xqnetwork/ddns_add','POST'))
     else:
      self.assertEqual(method,'GET');self.assertIn('add_server?',ep)
      q=urllib.parse.parse_qs(urllib.parse.urlsplit(ep).query)
      self.assertEqual(int(q['id'][0]),{'no-ip.com':1,'oray.com':2,'3322.org':3,'dyndns.com':4}[name])
 def test_reject_unsupported_legacy_provider(self):
  c=self.client('RA72'); c.api_request=lambda *args,**kw: self.fail('unexpected request')
  with self.assertRaises(ValueError):c.add_ddns(service='cloudflare.com')
 def test_password_hash_modes(self):
  import hashlib
  for model in ('RA72','R3600','RA82','RB01','RC06','RN02'):
   c=self.client(model)
   for mode,algorithm in ((0,hashlib.sha1),(1,hashlib.sha256)):
    c.new_encrypt_mode=mode
    inner=algorithm(('example'+c.PUBLIC_KEY).encode()).hexdigest()
    expected=algorithm(('nonce'+inner).encode()).hexdigest()
    self.assertEqual(c._hash_old_pwd('example','nonce'),expected)
 def test_backup_relative_url_and_reject_foreign_host(self):
  c=self.client('RA72')
  class Response:
   def __enter__(self):return self
   def __exit__(self,*args):pass
   def read(self):return b'test data'
  class Opener:
   def open(self,req,timeout): self.url=req.full_url; return Response()
  op=Opener()
  with tempfile.TemporaryDirectory() as d, patch('urllib.request.build_opener',return_value=op):
   out=str(Path(d)/'backup.bin')
   self.assertTrue(c.download_official_backup({'url':'/download/backup.tar.gz'},out))
   self.assertEqual(op.url,'http://192.0.2.1/download/backup.tar.gz')
   self.assertTrue(c.download_official_backup({'url':'192.0.2.1/download/backup.tar.gz'},out))
   self.assertEqual(op.url,'http://192.0.2.1/download/backup.tar.gz')
   self.assertEqual(Path(out).read_bytes(),b'test data')
   with self.assertRaises(ValueError):c.download_official_backup({'url':'http://elsewhere.invalid/download/x'},out)
   with self.assertRaises(ValueError):c.download_official_backup({'url':'/download/../x'},out)
if __name__=='__main__':unittest.main(verbosity=2)
