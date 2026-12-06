import {test} from 'node:test';
import assert from 'node:assert/strict';
import {messages,languages} from './messages.js';
test('every language includes every landing page string',()=>{assert.deepEqual(Object.keys(languages),['en','si','ta']);for(const l of Object.keys(languages)){assert.deepEqual(Object.keys(messages[l]).sort(),Object.keys(messages.en).sort());assert.ok(Object.values(messages[l]).every(v=>typeof v==='string'&&v.length>0));}});
test('Sinhala and Tamil labels contain native script',()=>{assert.match(languages.si,/[\u0D80-\u0DFF]/);assert.match(languages.ta,/[\u0B80-\u0BFF]/);});
