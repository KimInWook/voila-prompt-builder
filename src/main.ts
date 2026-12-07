import { createApp } from 'vue'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './style.css'
import App from './App.vue'
import PracticeAI from './components/PracticeAI.vue'

// 연습용 AI 창은 새 탭에서 따로 열린다(.claude/plans/tutorial-practice.md 3장)
const isPracticeAI = location.pathname.replace(/\/+$/, '') === '/practice/ai'
createApp(isPracticeAI ? PracticeAI : App).mount('#app')
