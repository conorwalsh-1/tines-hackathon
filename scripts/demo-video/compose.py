import json,subprocess,glob,os,sys
os.chdir(sys.argv[1])
c=json.load(open('captions.json')); caps=c['captions']; end=c['end']
org=glob.glob('org/*.webm')[0]; phone=glob.glob('phone/*.webm')[0]
font='/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
if not os.path.exists(font): font=[f for f in glob.glob('/usr/share/fonts/opentype/inter/Inter-*.otf') if 'Medium' in f or 'Bold' in f][0]
filters=[]
for i,cp in enumerate(caps):
    t1=caps[i+1]['t'] if i+1<len(caps) else end
    open(f'cap{i}.txt','w').write(cp['text'])
    filters.append(f"drawtext=fontfile={font}:textfile=cap{i}.txt:fontsize=40:fontcolor=white:x=60:y=(150-text_h)/2:enable='between(t,{cp['t']:.2f},{t1:.2f})'")
labels=[f"drawtext=fontfile={font}:text='Organiser':fontsize=24:fontcolor=0x9CA3AF:x=60:y=1048",
        f"drawtext=fontfile={font}:text='Guest phone':fontsize=24:fontcolor=0x9CA3AF:x=1467:y=1048",
        f"drawtext=fontfile={font}:text='headCount':fontsize=26:fontcolor=0xD4AF37:x=w-tw-60:y=(150-text_h)/2"]
fc=(f"color=c=0x111827:s=1920x1080:d={end:.2f}[bg];[0:v]scale=1360:850,setsar=1[o];[1:v]scale=393:850,setsar=1[p];"
    f"[bg][o]overlay=60:180:shortest=0[a];[a][p]overlay=1467:180[b];[b]"+",".join(filters+labels)+",format=yuv420p[v]")
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',org,'-i',phone,'-filter_complex',fc,'-map','[v]','-t',f'{end:.2f}','-r','30','-c:v','libx264','-preset','medium','-crf','23','-movflags','+faststart','demo.mp4'],check=True)
for i,cp in enumerate(caps): subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f"{min(cp['t']+2.5,end-0.5):.2f}",'-i','demo.mp4','-frames:v','1',f'f{i:02d}.png'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-ss','1.5','-i','demo.mp4','-frames:v','1','poster.png'],check=True)
print(len(caps),'captions',round(end,1),'s')
