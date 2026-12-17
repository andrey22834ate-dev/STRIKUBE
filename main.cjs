const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
function createWindow(){
 const appIcon = path.join(__dirname,'assets','strikube.ico');
 const win = new BrowserWindow({width:1440,height:900,minWidth:960,minHeight:600,backgroundColor:'#0b0d10',autoHideMenuBar:true,icon:appIcon,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.loadFile(path.join(__dirname,'index.html'));
 win.webContents.setWindowOpenHandler(({url})=>{ if(/^https?:/i.test(url)) shell.openExternal(url); return {action:'deny'}; });
}
app.whenReady().then(()=>{app.setAppUserModelId('com.raiberx.strikube');createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
