import os,json,uuid
import requests
s=json.load(open('/root/.cache/lovable-auth/session.json'))
base=os.environ['SUPABASE_URL'].rstrip('/')+'/rest/v1/'
key=os.environ['SUPABASE_PUBLISHABLE_KEY']
headers={'apikey':key,'Authorization':'Bearer '+s['access_token'],'Content-Type':'application/json','Prefer':'return=representation'}
anon={'apikey':key}
def req(method,path,data=None,h=headers):
 return requests.request(method,base+path,headers=h,json=data,timeout=30)
def good(r):
 if not r.ok: raise AssertionError('request failed: '+str(r.status_code)+' '+r.text[:300])
 return r.json() if r.content else None
p=None;l=None
try:
 r=req('GET','arcade_game_scores?select=*',h=anon)
 assert r.status_code in (401,403),r.status_code
 print('raw anonymous score reads blocked')
 r=req('GET','billing_compensation_grants?select=staff_user_id')
 assert r.status_code in (401,403),r.status_code
 print('staff identifiers blocked')
 other=str(uuid.uuid4())
 for fn in ['has_staff_role','is_admin','is_support','is_moderator','is_billing','is_community_manager','is_staff','is_staff_admin']:
  data={'uid':other}
  if fn=='has_staff_role':data['roles']=['admin','support']
  assert good(req('POST','rpc/'+fn,data)) is False,fn
 print('all eight foreign staff-role queries denied')
 r=req('POST','rpc/claim_mystery_prize',{'p_user':s['user_id'],'p_prize':'credits100'})
 assert r.status_code in (401,403),r.status_code
 print('browser cannot grant welcome rewards')
 p=good(req('POST','projects',{'owner_id':s['user_id'],'name':'Temporary security date test','code':'<!doctype html><p>test</p>','published_at':'2000-01-01T00:00:00Z'}))[0]['id']
 rows=good(req('PATCH','projects?id=eq.'+p,{'published_at':'2001-01-01T00:00:00Z'}))
 assert rows[0]['published_at'] is None
 print('creation publication date cannot be forged')
 l=good(req('POST','marketplace_listings',{'seller_id':s['user_id'],'title':'Temporary security date test','description':'Temporary test','category':'game','price_cents':0,'created_at':'2000-01-01T00:00:00Z'}))[0]
 assert not l['created_at'].startswith('2000-')
 rows=good(req('PATCH','marketplace_listings?id=eq.'+l['id'],{'created_at':'2001-01-01T00:00:00Z'}))
 assert rows[0]['created_at']==l['created_at']
 print('listing dates are pinned on create and edit')
finally:
 if l:good(req('DELETE','marketplace_listings?id=eq.'+l['id']))
 if p:good(req('DELETE','projects?id=eq.'+p))
 print('temporary rows removed')
