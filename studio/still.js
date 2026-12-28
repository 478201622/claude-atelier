// The same attribution travels with gallery plates and exported stills.
// Only metadata chunks change. Compressed pixel data is copied verbatim.
const utf8 = new TextEncoder()
function textBlock(key, value) {
  const data = utf8.encode('iTXt' + key + '\0\0\0\0\0' + value)
  const chunk = new Uint8Array(data.length + 8)
  const view = new DataView(chunk.buffer)
  view.setUint32(0, data.length - 4)
  chunk.set(data, 4)
  let crc = 0xffffffff
  for (const byte of data) {
    crc ^= byte
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  view.setUint32(chunk.length - 4, ~crc)
  return chunk
}

export async function creditedPNG(blob, frame) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const view = new DataView(bytes.buffer)
  if (view.getUint32(0) !== 0x89504e47) throw Error('Expected a PNG')
  const parts = [bytes.subarray(0, 8)]
  const ignored = new Set(['tEXt', 'iTXt', 'zTXt', 'tIME', 'eXIf'])
  let tagged = false
  for (let i = 8; i + 12 <= bytes.length;) {
    const end = i + 12 + view.getUint32(i)
    const tag = String.fromCharCode(...bytes.subarray(i + 4, i + 8))
    if (end > bytes.length) throw Error('Truncated PNG')
    if (tag === 'IDAT' && !tagged) {
      parts.push(textBlock('Title', 'Claude Atelier v21 · F ' + frame),
        textBlock('Author', '角色原案 ZipZipPipe · 3D 改编 夏茵之梦'),
        textBlock('Copyright', '《Claude Atelier》v21 ｜ 角色原案 ZipZipPipe https://www.bilibili.com/opus/1233069202138464289 ｜ 3D 改编、绑定与动作 夏茵之梦 https://github.com/478201622/claude-atelier ｜ 仅限非商业。三维改编贡献采用 CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/'),
        textBlock('Source', 'https://github.com/478201622/claude-atelier/blob/main/LICENSE.md'))
      tagged = true
    }
    if (!ignored.has(tag)) parts.push(bytes.subarray(i, end))
    i = end
    if (tag === 'IEND' && tagged) return new Blob(parts, {type: 'image/png'})
  }
  throw Error('Missing PNG data')
}
