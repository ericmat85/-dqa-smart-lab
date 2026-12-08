import {readFileSync} from 'node:fs'
import {loadingFlaskSvg} from './src/flaskLoading.mjs'
import {fileURLToPath} from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
let defaultEnglish=false

// https://vite.dev/config/
export default defineConfig({
  // Transform the shell entry points before the first browser worker navigates to them.
  server:process.env.BROWSER_MODE ? {warmup:{clientFiles:['./src/main.jsx','./src/LmsApp.jsx','./src/LabApp.jsx','./src/RequestApp.jsx']}} : {},
  // Keep existing external-font imports out of dynamic CSS preloads: a font outage must not block app bootstrap.
  build:{cssCodeSplit:false},
  optimizeDeps:{exclude:['@dqa/i18n/jsx-runtime','@dqa/i18n/jsx-dev-runtime']},
  resolve:{alias:{'@dqa/i18n':fileURLToPath(new URL('./src/localized-jsx',import.meta.url))}},
  plugins: [react({jsxImportSource:'@dqa/i18n'}),{
    name:'dqa-live-localization',enforce:'post',
    configResolved(config){defaultEnglish=config.env.VITE_DEFAULT_UI_LANGUAGE==='en';},
    transformIndexHtml(html){
      const shell=html.replace('<!--dqa-loading-styles-->',()=>'<style>'+readFileSync(new URL('./src/FlaskLoading.css',import.meta.url),'utf8')+'</style>').replace('<!--dqa-loading-flask-->',()=>loadingFlaskSvg('dqa-initial-flask'));
      return defaultEnglish?shell.replace('lang="zh-Hant"','lang="en"').replace('頁面載入中…','Loading page…'):shell;
    },
    // React adds custom JSX runtimes to include; remove them so source dictionaries stay live.
    config(config){if(config.optimizeDeps?.include)config.optimizeDeps.include=config.optimizeDeps.include.filter(dependency=>!dependency.startsWith('@dqa/i18n/'));},
  }],
  css:{postcss:{plugins:[{postcssPlugin:'dqa-ui-font-scale',Declaration(decl){if(decl.prop==='font-size'&&/^\d*\.?\d+px$/.test(decl.value))decl.value=`calc(${decl.value} * var(--ui-font-scale,1))`;else if(decl.prop==='font'&&!decl.value.includes('--ui-font-scale'))decl.value=decl.value.replace(/(\d*\.?\d+px)/,size=>`calc(${size} * var(--ui-font-scale,1))`);}}]}},
})
