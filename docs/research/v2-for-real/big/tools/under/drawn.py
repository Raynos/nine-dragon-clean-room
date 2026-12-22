"""the join's check "is it tested as it is drawn?" on this build alone: JT=<the folder tools/join> drawn.py [other script of tools/join, arguments]"""
import os,subprocess,sys,json
a=sys.argv[1:] or ['asdrawn.py']; os.environ['JOIN_DIR']=os.getcwd()
sys.exit(subprocess.run([sys.executable,os.path.join(os.environ['JT'],a[0]),*a[1:]]).returncode)
