"""Render original game announcements with FFmpeg's flite filter."""
from pathlib import Path
import subprocess
lines = {
    'welcome': 'Welcome to Dominator. Please fill all available seats. Pull your harness down and fasten your seat belt.',
    'items': 'Attention riders. Please put phones and all loose articles in the storage bins. Thank you.',
    'wait': 'Attention guests. We are experiencing a temporary delay. Thank you for your patience.',
    'exit': 'Welcome back riders. Please check for belongings and follow the exit signs. Enjoy your day at Dorney Park.',
    'last': 'Attention guests. The queue for Dominator is now closed for the evening. Thank you for visiting.'
}
for key, message in lines.items():
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','lavfi','-i',f"flite=text='{message}':voice=slt",
                    '-af','highpass=f=270,lowpass=f=3560,acompressor=threshold=0.09:ratio=3,volume=2.7,aecho=0.85:0.84:94:0.17',
                    '-ar','22050','-b:a','32k',str(Path(__file__).with_name(key+'.mp3'))],check=True)
