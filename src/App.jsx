import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

export default function App() {
  const [mode, setMode] = useState('login') // login | register
  const [session, setSession] = useState(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [todos, setTodos] = useState([])
  const [text, setText] = useState('')

  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState('asc')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) fetchTodos()
  }, [session])

  const handleAuth = async () => {
    setLoading(true)

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      if (error) alert(error.message)
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password
      })
      if (error) alert(error.message)
    }

    setLoading(false)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  const fetchTodos = async (currentOrder = order) => {
    setLoading(true)

    const user = (await supabase.auth.getUser()).data.user

    const { data } = await supabase
      .from('todos')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: currentOrder === 'asc' })

    setTodos(data || [])
    setLoading(false)
  }

  const addTodo = async () => {
    if (!text) return
    setLoading(true)

    const user = (await supabase.auth.getUser()).data.user

    await supabase.from('todos').insert([
      {
        text,
        completed: false,
        user_id: user.id
      }
    ])

    setText('')
    await fetchTodos()
  }

  const deleteTodo = async (id) => {
    setLoading(true)
    await supabase.from('todos').delete().eq('id', id)
    await fetchTodos()
  }

  const toggleTodo = async (todo) => {
    setLoading(true)
    await supabase
      .from('todos')
      .update({ completed: !todo.completed })
      .eq('id', todo.id)

    await fetchTodos()
  }

  const toggleOrder = () => {
    const newOrder = order === 'asc' ? 'desc' : 'asc'
    setOrder(newOrder)
    fetchTodos(newOrder)
  }

  if (!session) {
    return (
      <div className="container">
        <div className="card auth">
          <h1>{mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}</h1>
          <p>
            {mode === 'login'
              ? 'Hesabına giriş yap'
              : 'Yeni hesap oluştur'}
          </p>

          <input
            className="input"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />

          <input
            className="input"
            type="password"
            placeholder="Şifre"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />

          <button className="btn primary" onClick={handleAuth}>
            {mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}
          </button>

          <p className="switchText">
            {mode === 'login'
              ? 'Hesabın yok mu?'
              : 'Zaten hesabın var mı?'}{' '}
            <span
              className="switchLink"
              onClick={() =>
                setMode(mode === 'login' ? 'register' : 'login')
              }
            >
              {mode === 'login' ? 'Kayıt ol' : 'Giriş yap'}
            </span>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="card app">
        <div className="header">
          <h1>Todos</h1>
          <button className="btn danger" onClick={signOut}>
            Çıkış
          </button>
        </div>

        <div className="inputRow">
          <input
            className="input"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Yeni todo..."
          />
          <button className="btn primary" onClick={addTodo}>
            Ekle
          </button>
        </div>

        <div className="toolbar">
          <button className="btn outline" onClick={toggleOrder}>
            {order === 'asc' ? 'Eski → Yeni' : 'Yeni → Eski'}
          </button>
        </div>

        {loading && <div className="loader"></div>}

        <ul className="list">
          {todos.map(t => (
            <li key={t.id} className="item">
              <span
                className={`text ${t.completed ? 'completed' : ''}`}
                onClick={() => toggleTodo(t)}
              >
                {t.text}
              </span>

              <button
                className="btn danger small"
                onClick={() => deleteTodo(t.id)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}