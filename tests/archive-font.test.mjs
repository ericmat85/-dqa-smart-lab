import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import fontkit from '@pdf-lib/fontkit';
import {PDFDocument,PDFName,PDFDict,decodePDFRawStream} from 'pdf-lib';

// Inspect the actual embedded outlines: a working Unicode text map alone can
// conceal a broken font when the reader falls back to a locally installed font.
test('archived Traditional Chinese glyphs retain their outlines in the embedded subset',async()=>{
  const text='設備、簽核與複驗';
  const bytes=await readFile(new URL('../public/fonts/DQAArchiveSans-Regular.ttf',import.meta.url));
  const source=fontkit.create(bytes);
  const doc=await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font=await doc.embedFont(bytes,{subset:true});
  const glyphIds=font.encodeText(text).toString().slice(1,-1).match(/.{4}/g);
  doc.addPage().drawText(text,{font});
  const saved=await PDFDocument.load(await doc.save());
  const descriptor=saved.context.enumerateIndirectObjects().map(([,object])=>object)
    .find(object=>object instanceof PDFDict&&object.has(PDFName.of('FontFile2')));
  assert.ok(descriptor,'the archive must embed TrueType outlines');
  const stream=saved.context.lookup(descriptor.get(PDFName.of('FontFile2')));
  const subset=fontkit.create(decodePDFRawStream(stream).decode());
  for(const [i,glyph] of source.layout(text).glyphs.entries()){
    assert.ok(glyph.path.commands.length);
    assert.deepEqual(subset.getGlyph(parseInt(glyphIds[i],16)).path.commands,glyph.path.commands);
  }
});
