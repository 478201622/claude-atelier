const area = document.getElementById('creditText')
const action = document.getElementById('copyCredit')
const result = document.getElementById('result')
const [design,model] = document.querySelectorAll('.creditline a')
const license = document.querySelector('#credit a[rel="license"]')
const source = document.querySelector('nav .git')
area.value = [
  '《Claude Atelier》V43 在线画廊 · V42 工程',
  '角色原案 ' + design.textContent + ' ' + design.href,
  '3D 改编、绑定与动作 ' + model.textContent + ' ' + source.href,
  '动作参考 Ajian Motion 6.3.1 · MIT https://github.com/Ajian-Motion/ajian-motion 和 Quaternius · CC0 1.0 https://quaternius.com/',
  '仅限非商业。三维改编贡献采用 ' + license.textContent + ' ' + license.href
].join(' ｜ ')
action.hidden = false
action.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(area.value)
    area.hidden = true
    result.textContent = '已复制两方署名、来源和许可链接。'
  } catch {
    area.hidden = false
    area.focus()
    area.select()
    result.textContent = '已选中署名文字，可直接复制。'
  }
})
