const assert = require("node:assert/strict")
const test = require("node:test")
const { parseServerName } = require("../lib/server-name.ts")

const cases = [
  // 没有标签：原样返回
  ["JP45-HY2-DNS", "JP45-HY2-DNS", []],
  ["", "", []],
  // -RS 后缀，区分大小写，只认末尾
  ["JP45-HY2-DNS-RS", "JP45-HY2-DNS", ["hy2-rs"]],
  ["JP45-HY2-DNS-RS ", "JP45-HY2-DNS", ["hy2-rs"]],
  ["JP45-HY2-DNS-rs", "JP45-HY2-DNS-rs", []],
  ["JP45-RS-DNS", "JP45-RS-DNS", []],
  ["JP45-HY2-DNSRS", "JP45-HY2-DNSRS", []],
  // 末尾的「空格＋#标签」
  ["JP45-HY2-DNS #hy2-rs", "JP45-HY2-DNS", ["hy2-rs"]],
  ["JP45-HY2-DNS #hy2-rs #测试", "JP45-HY2-DNS", ["hy2-rs", "测试"]],
  ["JP45-HY2-DNS  #a   #b ", "JP45-HY2-DNS", ["a", "b"]],
  ["香港 01 #测试", "香港 01", ["测试"]],
  // 两种写法混用，重复的只留一个
  ["JP45-HY2-DNS-RS #测试", "JP45-HY2-DNS", ["hy2-rs", "测试"]],
  ["JP45-HY2-DNS-RS #hy2-rs", "JP45-HY2-DNS", ["hy2-rs"]],
  // 中间的 #、没有空格的 #、空标签都不算
  ["JP45 #1 HY2", "JP45 #1 HY2", []],
  ["JP45#测试", "JP45#测试", []],
  ["JP45 #", "JP45 #", []],
  ["JP45 ##", "JP45 ##", []],
  ["JP45 #1 HY2 #测试", "JP45 #1 HY2", ["测试"]],
  // 去掉标签后名字为空：按原名显示
  ["-RS", "-RS", []],
  [" #测试", " #测试", []],
  ["-RS #测试", "-RS #测试", []],
]

for (const [name, displayName, tags] of cases) {
  test(`parseServerName(${JSON.stringify(name)})`, () => {
    assert.deepEqual(parseServerName(name), { displayName, tags })
  })
}
