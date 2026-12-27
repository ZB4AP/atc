import test from 'node:test';
import assert from 'node:assert/strict';
import { gewoneStemmen, accentVan } from '../js/stem.js';
const s = (name, lang = 'en-US', voiceURI = 'com.apple.speech.synthesis.voice.' + name) => ({ name, lang, voiceURI });
test('nooit een grapstem van Apple', () => {
  const l = [s('Bahh'), s('Zarvox'), s('Trinoids'), s('Bells'), s('Eddy (Engels (VK))', 'en-GB', 'com.apple.eloquence.en-GB.Eddy'), s('Daniel', 'en-GB', 'com.apple.voice.compact.en-GB.Daniel'), s('Samantha', 'en-US', 'com.apple.voice.compact.en-US.Samantha'), s('Xander', 'nl-NL', 'x')];
  assert.deepEqual(gewoneStemmen(l).map(q => q.name), ['Daniel', 'Samantha']);
  assert.deepEqual(gewoneStemmen([s('Zarvox'), s('Onbekend', 'en-ZA', 'iets')]).map(q => q.name), ['Onbekend']); assert.equal(gewoneStemmen([s('Zarvox')]).length, 0);
});
test('accent past bij de maatschappij en blijft gelijk', () => { assert.equal(accentVan('DAL12'), 'US'); assert.equal(accentVan('RYR7OP'), 'IE'); assert.equal(accentVan('KLM1'), accentVan('KLM94X')); });
