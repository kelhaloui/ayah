import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const window = {};
for (const file of ['270/data.js', 'phonics-190.js']) {
  vm.runInNewContext(readFileSync(new URL('../' + file, import.meta.url), 'utf8'), {window});
}
const { AyahSounds: bank, LITTLE_AYAH_TV_DATA: {words} } = window;
const clips = new Set();
test('all positions have an Arabic sound, a name and a vowel mark or reading rule', () => {
  let count = 0;
  for (const [n,word] of words.entries()) {
    for (const [i,letter] of word.letters.entries()) {
      assert.ok(bank.label(word,i), word.id + ' ' + letter.grapheme);
      const paths = ['name','sound','mark'].map(method=>bank[method](word,i));
      assert.equal(new Set(paths).size,3);
      for (const path of paths) {
        assert.match(path,/^sounds-190\/[0-9]{3}\.mp3\?v=1\.9\.1$/);
        if (!clips.has(path)) {
          assert.ok(statSync(new URL('../' + path,import.meta.url)).size > 850,path);
          clips.add(path);
        }
      }
      count++;
    }
    if(n===69)assert.equal(count,247);
  }
  assert.equal(count,973);
  assert.equal(clips.size,304);
  assert.equal(readdirSync(new URL('../sounds-190/',import.meta.url)).length,clips.size);
});
test('marked and unmarked letters use word context',()=>{
  for(const [text,index,expected] of [
    ['شَمْسٌ',0,'شَ'],['شَمْسٌ',1,'شَمْ'],['شَمْسٌ',2,'سٌ'],
    ['بَيْتٌ',1,'بَيْ'],['قَمَرٌ',2,'رٌ'],['جَنَّةٌ',1,'جَنَّ'],
    ['عَشِيٌّ',2,'شِيٌّ'],['كِتَابٌ',2,'تَا'],['نُورٌ',1,'نُو'],['قِثَّاءٌ',2,'قِثَّا'],
    ['رَجْوَى',3,'وَى'],['عَصًا',2,'صًا'],['عَبْدُ الْوَدُودِ',3,'دُلْ']
  ]){
    const w=words.find(w=>w.arabic===text);
    assert.equal(bank.label(w,index),expected,text);
  }
  const sun=words[0],moon=words[1];
  assert.equal(bank.name(sun,1),bank.name(moon,1));
  assert.notEqual(bank.sound(sun,1),bank.sound(moon,1));
  assert.notEqual(bank.mark(sun,1),bank.mark(moon,1));
});
