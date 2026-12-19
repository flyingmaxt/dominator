"""Regenerate the game's original, offline station PA using Flite in FFmpeg."""
import json
import subprocess
from pathlib import Path

folder = Path(__file__).parent
for name, words in json.loads((folder / 'messages.json').read_text()).items():
    subprocess.run([
        'ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i',
        f"flite=text='{words}':voice=slt",
        '-af', 'highpass=f=320,lowpass=f=3700,acompressor=threshold=0.075:ratio=4,volume=2.3,aecho=0.86:0.85:58|113:0.21|0.09',
        '-ar', '22050', '-b:a', '40k', str(folder / f'{name}.mp3')
    ], check=True)
