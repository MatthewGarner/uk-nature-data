"""Nightly bird migration over the Channel coast from weather-radar vertical profiles (ENRAM/Aloft VPTS, CC0).
Usage: radar.py RAWDIR OUT.json. Method: METHODS.md section N."""
import pandas as pd, numpy as np, glob, sys, json, os
R,OUT=sys.argv[1],sys.argv[2]
def sun_alt(t,lat,lon):   # NOAA approximation, degrees
    d=(t-pd.Timestamp('2000-01-01T12:00Z')).total_seconds()/86400
    g=np.radians((357.529+0.98560028*d)%360); q=(280.459+0.98564736*d)%360
    L=np.radians(q+1.915*np.sin(g)+0.020*np.sin(2*g)); e=np.radians(23.439-0.00000036*d)
    ra=np.arctan2(np.cos(e)*np.sin(L),np.cos(L)); dec=np.arcsin(np.sin(e)*np.sin(L))
    gmst=(18.697374558+24.06570982441908*d)%24; ha=np.radians(gmst*15+lon)-ra
    la=np.radians(lat); return np.degrees(np.arcsin(np.sin(la)*np.sin(dec)+np.cos(la)*np.cos(dec)*np.cos(ha)))
out={}
for r in ('bejab','frabb'):
    fs=sorted(glob.glob(f"{R}/{r}_*.csv.gz")); parts=[]
    for f in fs:
        d=pd.read_csv(f,usecols=['datetime','height','u','v','ff','dd','sd_vvp','sd_vvp_threshold','gap','dens','radar_latitude','radar_longitude'])
        parts.append(d)
    d=pd.concat(parts); d['t']=pd.to_datetime(d.datetime)
    lat,lon=d.radar_latitude.iloc[0],d.radar_longitude.iloc[0]
    d=d[(d.height>=200)&(d.height<4000)]                       # drop the lowest bin (ground clutter) and above 4 km
    bird=(~d.gap.astype(bool))&(d.sd_vvp>=d.sd_vvp_threshold)    # sd_vvp below threshold = rain or insects, not birds
    d['dens']=np.where(bird,d.dens.fillna(0),0.0); d['ff']=d.ff.fillna(0)
    d['mtr']=d.dens*d.ff*3.6*0.2                                 # birds per km of front per hour, per 200 m bin
    p=d.groupby('t').agg(mtr=('mtr','sum')).reset_index()
    uv=d.assign(wu=d.u.fillna(0)*d.dens,wv=d.v.fillna(0)*d.dens).groupby('t')[['wu','wv','dens']].sum().reset_index()
    p=p.merge(uv,on='t'); p['alt']=[sun_alt(t,lat,lon) for t in p.t]
    p=p[p.alt<-6]                                                # night only (civil twilight)
    p['night']=(p.t-pd.Timedelta(hours=12)).dt.date              # a night belongs to the evening it starts
    # birds crossing per km of front in the night = integral of MTR over time (profiles are 5-min or 15-min)
    p=p.sort_values('t'); dt=p.t.diff().dt.total_seconds().div(3600).clip(upper=0.5).fillna(0.0833); p['n']=p.mtr*dt
    N=p.groupby('night').agg(birds=('n','sum'),wu=('wu','sum'),wv=('wv','sum'),hours=('t','count')).reset_index()
    N['dir']=(np.degrees(np.arctan2(N.wu,N.wv))+360)%360
    N=N[N.hours>=20]                                              # skip nights with large data gaps
    out[r]=dict(lat=lat,lon=lon,nights={str(k):[round(float(b)),round(float(dd))] for k,b,dd in zip(N.night,N.birds,N.dir)})
    s=pd.Series({str(k):b for k,b in zip(N.night,N.birds)}); print(r,len(N),'nights; top 5:',s.sort_values().tail(5).round(-2).to_dict())
    au=N[pd.to_datetime(N.night).dt.month>=9]; sp=N[pd.to_datetime(N.night).dt.month<=5]
    print('  autumn mean dir',round(float((np.degrees(np.arctan2(au.wu.sum(),au.wv.sum()))+360)%360)),' spring mean dir',round(float((np.degrees(np.arctan2(sp.wu.sum(),sp.wv.sum()))+360)%360)))
    print('  share of season total in top 10% of nights: autumn',round(au.birds.nlargest(max(1,len(au)//10)).sum()/au.birds.sum(),2),' spring',round(sp.birds.nlargest(max(1,len(sp)//10)).sum()/sp.birds.sum(),2))
json.dump(out,open(OUT,"w"))
