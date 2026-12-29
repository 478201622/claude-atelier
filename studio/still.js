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

const gardenCredit = "Moon garden vista • 月读漫游\nhttps://yachiyo.hk/roam/\n\n# MIT License\n\nCopyright (c) 2026 redchenk\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n"

export async function creditedPNG(blob, frame, set = '') {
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
      parts.push(textBlock('Title', 'Claude Atelier v33 · F ' + frame),
        textBlock('Author', '角色原案 ZipZipPipe · 3D 改编 夏茵之梦'),
        textBlock('Copyright', '《Claude Atelier》v33 ｜ 角色原案 ZipZipPipe https://www.bilibili.com/opus/1233069202138464289 ｜ 3D 改编、绑定与动作 夏茵之梦 https://github.com/478201622/claude-atelier ｜ 仅限非商业。三维改编贡献采用 CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/'),
        textBlock('Source', 'https://github.com/478201622/claude-atelier/blob/main/LICENSE.md'))
      if (set) parts.push(textBlock('Description', 'Claude Atelier / ' + set))
      if (set==='moon') parts.push(textBlock('Comment',
        gardenCredit))
      tagged = true
    }
    if (!ignored.has(tag)) parts.push(bytes.subarray(i, end))
    i = end
    if (tag === 'IEND' && tagged) return new Blob(parts, {type: 'image/png'})
  }
  throw Error('Missing PNG data')
}
