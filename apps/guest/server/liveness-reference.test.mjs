import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceImageJpegBase64,MAX_REFERENCE_JPEG_BYTES} from './liveness-reference.mjs';
const fixture=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCSiiivHPaP/9k=','base64');
test('JPEG reference strips metadata and rejects non-JPEG, malformed and oversized input',()=>{
 const marker=Buffer.concat([Buffer.from([0xff,0xe1,0,8]),Buffer.from('SECRET')]);
 const withMeta=Buffer.concat([fixture.subarray(0,2),marker,fixture.subarray(2)]);
 const out=Buffer.from(referenceImageJpegBase64(withMeta),'base64');assert.deepEqual(out.subarray(0,2),Buffer.from([0xff,0xd8]));assert.equal(out.includes(Buffer.from('SECRET')),false);assert.equal(referenceImageJpegBase64(out),out.toString('base64'));
 for(const bad of [null,'https://example.test/image',new Uint8Array(MAX_REFERENCE_JPEG_BYTES+1),Buffer.from([0xff,0xd8,0xff,0xd9]),Buffer.concat([fixture,Buffer.from('x')]),fixture.subarray(0,fixture.length-1)])assert.equal(referenceImageJpegBase64(bad),null);
});
