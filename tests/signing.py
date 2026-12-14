"""In-memory fixtures only. No signing key, certificate or device is used."""
import sys, datetime as dt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'ios'))
from check_signing import check
team,bundle,udid='A123456789','vn.vietcalendar.app','UNIT-TEST'
now=dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
info=dict(CFBundleDisplayName="Việt Calendar", CFBundleName="Việt Calendar",
          CFBundleIdentifier=bundle, CFBundleVersion='20002', CFBundleShortVersionString='2.0.0',
          CFBundleSupportedPlatforms=['iPhoneOS'],UIDeviceFamily=[1,2])
ent={'application-identifier':team+'.'+bundle,'com.apple.developer.team-identifier':team}
profile=dict(ExpirationDate=now+dt.timedelta(days=1),Platform=['iOS'],TeamIdentifier=[team],
             Entitlements=ent,ApplicationIdentifierPrefix=[team],DeveloperCertificates=[b'fixture'],
             ProvisionedDevices=[udid])
params=dict(info=info,profile=profile,signed=ent,leaf=b'fixture',team=team,bundle=bundle,udid=udid)
check(**params)
bad=[dict(udid='WRONG'),dict(leaf=b'other'),dict(team='OTHER'),dict(bundle='wrong'),
     dict(profile=dict(profile,ExpirationDate=now)),dict(profile=dict(profile,ProvisionedDevices=[])),
     dict(info=dict(info,CFBundleDisplayName='VIỆT CALENDAR')),
     dict(info=dict(info,CFBundleSupportedPlatforms=['iPhoneSimulator'])),
     dict(signed={**ent,'application-identifier':'wrong'}),
     dict(profile=dict(profile,Entitlements={'application-identifier':'OTHER.*'})),
     dict(signed={**ent,'get-task-allow':True})]
for case in bad:
    try: check(**{**params,**case})
    except ValueError: continue
    raise AssertionError(case)
print('PASS profile checks on fixtures only: 1 accepted,',len(bad),'rejected')
