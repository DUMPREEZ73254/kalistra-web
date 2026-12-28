import { mount } from 'svelte'
import './app.css'
import './guide.css'
import App from './App.svelte'
import './pages.css'

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
import './teacher.css'
import './student.css'
import './monitor.css'
