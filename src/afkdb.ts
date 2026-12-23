import fs from 'fs'
const FILE = './afk.json'
export const loadAfk = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {})
export const saveAfk = (d: any) => fs.writeFileSync(FILE, JSON.stringify(d, null, 2))
