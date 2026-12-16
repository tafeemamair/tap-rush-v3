// Experimental Playgama-only build. Does not touch the Android/www output.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist-playgama');
const read = p => readFileSync(join(root,p),'utf8');
function replace(source, from, to) {
  if (!source.includes(from)) throw new Error('Playgama build anchor missing: '+from);
  return source.replace(from,to);
}
const html = read('index.html');
const markup = html.match(/<main\b[\s\S]*?<\/main>/);
if (!markup) throw new Error('Game shell missing');
let app = read('app.js');
app = replace(app, 'localStorage.getItem(this.key)', 'window.tapRushBridge.read(this.key)');
app = replace(app, 'localStorage.setItem(this.key, JSON.stringify(this.data))', 'window.tapRushBridge.write(this.key, JSON.stringify(this.data))');
app = replace(app, "window.addEventListener('DOMContentLoaded', () => {", "window.addEventListener('tap-rush-ready', () => {");
app = replace(app, "    startGame(mode = 'endless') {", "    startGame(mode = 'endless') {\n      if (window.tapRushBridge.blocked) return;");
app = replace(app, "        this.screenGameOver.classList.remove('hidden');\n        this.updateStartStats();", "        this.screenGameOver.classList.remove('hidden');\n        this.updateStartStats();\n        window.tapRushBridge.afterRun();");
app = replace(app, 'if (window.tapRushSettings?.soundEnabled === false) return;', 'if (window.tapRushBridge.muted || window.tapRushSettings?.soundEnabled === false) return;');
app = replace(app, 'if (!this.ctx || window.tapRushSettings?.soundEnabled === false) return;', 'if (!this.ctx || window.tapRushBridge.muted || window.tapRushSettings?.soundEnabled === false) return;');
let settings = read('settings.js');
settings = replace(settings, 'localStorage.getItem(STORAGE_KEY)', 'window.tapRushBridge.read(STORAGE_KEY)');
settings = replace(settings, 'localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))', 'window.tapRushBridge.write(STORAGE_KEY, JSON.stringify(settings))');
settings = replace(settings, "window.addEventListener('DOMContentLoaded', () => {", "window.addEventListener('tap-rush-ready', () => {");
settings = replace(settings, 'if (!settings.music || document.hidden || !musicContext) return;', 'if (window.tapRushBridge.muted || !settings.music || document.hidden || !musicContext) return;');
settings = replace(settings, 'if (!settings.music || document.hidden || musicTimer !== null) return;', 'if (window.tapRushBridge.muted || !settings.music || document.hidden || musicTimer !== null) return;');
settings = replace(settings, 'setPreference, vibrate, stopMusic', 'setPreference, vibrate, stopMusic, startMusic');
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Tap Rush</title><script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"><'+'/script><script defer src="bootstrap.js"><'+'/script></head><body></body></html>');
writeFileSync(join(out,'game-shell.html'), markup[0]);
writeFileSync(join(out,'app.js'),app);
writeFileSync(join(out,'settings.js'),settings);
copyFileSync(join(root,'style.css'),join(out,'style.css'));
copyFileSync(join(root,'playgama/bootstrap.js'),join(out,'bootstrap.js'));
writeFileSync(join(out,'playgama-bridge-config.json'), JSON.stringify({advertisement:{interstitial:{placements:[{id:'game_over'}]}}},null,2)+'\n');
console.log('Experimental Playgama build: '+out+' (not approved for submission)');
