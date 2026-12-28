const area = document.getElementById('creditText')
const action = document.getElementById('copyCredit')
const result = document.getElementById('result')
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
