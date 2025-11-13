import React, { useMemo, useState } from 'react'

function toIntSafe(s, fallback = 0) {
  if (s === null || s === undefined || s === '') return fallback
  const x = ('' + s).replace(/,/g, '')
  const n = parseInt(x, 10)
  return Number.isNaN(n) ? fallback : n
}

export default function App() {
  // text inputs
  const [username, setUsername] = useState('')
  const [fullname, setFullname] = useState('')
  const [description, setDescription] = useState('')

  // toggles
  const [hasProfilePic, setHasProfilePic] = useState(true)
  const [hasExtUrl, setHasExtUrl] = useState(false)
  const [isPrivate, setIsPrivate] = useState(false)

  // numeric overrides
  const [postnum, setPostnum] = useState('32')
  const [followers, setFollowers] = useState('1000')
  const [follows, setFollows] = useState('955')

  // status
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/predict'

  // derived numeric preview (same logic as server)
  const converted = useMemo(() => {
    const uname = (username || '').trim()
    const numperlen = uname.length
    const fname = (fullname || '').trim()
    const fullname_words = fname === '' ? 0 : (fname.match(/\S+/g) || []).length
    const numperlenf = fname.length
    const nameeq = (fname !== '' && uname !== '' && fname.replace(/\s+/g, '').toLowerCase() === uname.toLowerCase()) ? 1 : 0
    const deslen = (description || '').length
    const exturl_flag = hasExtUrl || (/http[s]?:\/\//i.test(description) || /www\./i.test(description)) ? 1 : 0

    return {
      pp: hasProfilePic ? 1 : 0,
      numperlen,
      fullname_words,
      numperlenf,
      nameeq,
      deslen,
      exturl_flag,
      privorpub: isPrivate ? 1 : 0,
      postnum: toIntSafe(postnum, 0),
      followers: toIntSafe(followers, 0),
      follows: toIntSafe(follows, 0)
    }
  }, [username, fullname, description, hasProfilePic, hasExtUrl, isPrivate, postnum, followers, follows])

  const invalidNumber = (s) => {
    if (s === '') return false
    return Number.isNaN(Number(('' + s).replace(/,/g, '')))
  }

  function prettyJSONInput() {
    const inputVector = [
      converted.pp,
      converted.numperlen,
      converted.fullname_words,
      converted.numperlenf,
      converted.nameeq,
      converted.deslen,
      converted.exturl_flag,
      converted.privorpub,
      converted.postnum,
      converted.followers,
      converted.follows
    ]
    return JSON.stringify({ input: inputVector }, null, 2)
  }

  async function copyInputToClipboard() {
    try {
      await navigator.clipboard.writeText(prettyJSONInput())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (e) {
      setCopied(false)
    }
  }

  async function handleSubmit(e) {
    e?.preventDefault()
    setError(null)
    setResult(null)

    if (invalidNumber(postnum) || invalidNumber(followers) || invalidNumber(follows)) {
      setError('Posts / Followers / Follows must be numeric (commas allowed).')
      return
    }

    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('pp', converted.pp)
      fd.append('numperlen', converted.numperlen)
      fd.append('fullname', converted.fullname_words)
      fd.append('numperlenf', converted.numperlenf)
      fd.append('nameequsername', converted.nameeq)
      fd.append('deslen', converted.deslen)
      fd.append('exturl', converted.exturl_flag)
      fd.append('privorpub', converted.privorpub)
      fd.append('postnum', converted.postnum)
      fd.append('followers', converted.followers)
      fd.append('follows', converted.follows)

      // raw text fallback
      fd.append('username', username)
      fd.append('fullname_text', fullname)
      fd.append('description', description)

      const resp = await fetch(API, { method: 'POST', body: fd })
      if (!resp.ok) {
        const txt = await resp.text()
        throw new Error(`Server ${resp.status}: ${txt}`)
      }
      const data = await resp.json()
      setResult(data)
      setError(null)
    } catch (err) {
      setError(err.message || String(err))
    } finally {
      setLoading(false)
    }
  }

  function fillSample(real = true) {
    if (real) {
      setUsername('riteshyadav')
      setFullname('Ritesh Yadav')
      setDescription('Student • Developer • Contact: ritesh@example.com')
      setHasProfilePic(true)
      setHasExtUrl(false)
      setIsPrivate(false)
      setPostnum('32')
      setFollowers('1000')
      setFollows('955')
    } else {
      setUsername('xq9_auto_123')
      setFullname('')
      setDescription('Buy followers! http://spam.example')
      setHasProfilePic(false)
      setHasExtUrl(true)
      setIsPrivate(true)
      setPostnum('2')
      setFollowers('15')
      setFollows('5000')
    }
    setResult(null)
    setError(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-6">
      <div className="w-full max-w-6xl">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Insta Fake Detector</h1>
            <p className="text-sm text-slate-500">Type text fields — the UI converts them into numeric features and sends to your model.</p>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Username</span>
                    <span className="text-xs text-slate-400">text</span>
                  </div>
                  <input value={username} onChange={e => setUsername(e.target.value)} placeholder="riteshyadav"
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                </label>

                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Full name</span>
                    <span className="text-xs text-slate-400">text</span>
                  </div>
                  <input value={fullname} onChange={e => setFullname(e.target.value)} placeholder="Ritesh Yadav"
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                </label>

                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Description / Bio</span>
                    <span className="text-xs text-slate-400">text / may contain URL</span>
                  </div>
                  <input value={description} onChange={e => setDescription(e.target.value)}
                    placeholder="Student • Developer • Contact: ritesh@example.com"
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                </label>

                <div className="flex gap-3 items-center">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasProfilePic} onChange={e => setHasProfilePic(e.target.checked)} className="h-4 w-4" />
                    <span className="text-sm text-slate-700">Profile pic</span>
                  </label>

                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasExtUrl} onChange={e => setHasExtUrl(e.target.checked)} className="h-4 w-4" />
                    <span className="text-sm text-slate-700">Has external URL</span>
                  </label>

                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} className="h-4 w-4" />
                    <span className="text-sm text-slate-700">Private</span>
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <label>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Posts</span>
                    <span className="text-xs text-slate-400">{postnum.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</span>
                  </div>
                  <input type="range" min="0" max="1000" step="1" value={Number(postnum || 0)} onChange={e => setPostnum(String(e.target.value))} className="mt-2 w-full" />
                  <input value={postnum} onChange={e => setPostnum(e.target.value)} placeholder="32" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200" inputMode="numeric" />
                </label>

                <label>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Followers</span>
                    <span className="text-xs text-slate-400">{followers.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</span>
                  </div>
                  <input type="range" min="0" max="200000" step="1" value={Number(followers || 0)} onChange={e => setFollowers(String(e.target.value))} className="mt-2 w-full" />
                  <input value={followers} onChange={e => setFollowers(e.target.value)} placeholder="1000" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200" inputMode="numeric" />
                </label>

                <label>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Follows</span>
                    <span className="text-xs text-slate-400">{follows.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</span>
                  </div>
                  <input type="range" min="0" max="200000" step="1" value={Number(follows || 0)} onChange={e => setFollows(String(e.target.value))} className="mt-2 w-full" />
                  <input value={follows} onChange={e => setFollows(e.target.value)} placeholder="955" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200" inputMode="numeric" />
                </label>

                <div className="flex gap-3 mt-2">
                  <button type="button" onClick={() => fillSample(true)} className="flex-1 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">Sample: Real</button>
                  <button type="button" onClick={() => fillSample(false)} className="flex-1 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">Sample: Fake-like</button>
                </div>

                <div className="flex gap-3 mt-1">
                  <button type="button" onClick={handleSubmit} disabled={loading} className={`flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg text-white font-semibold ${loading ? 'bg-indigo-300' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                    {loading ? (
                      <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeDasharray="60" strokeLinecap="round" fill="none"/></svg>
                        Predicting...
                      </>
                    ) : 'Predict'}
                  </button>

                  <button type="button" onClick={() => { setUsername(''); setFullname(''); setDescription(''); setPostnum('0'); setFollowers('0'); setFollows('0'); setError(null); setResult(null); }} className="py-2 px-4 rounded-lg border border-slate-200 bg-white text-sm">Reset</button>
                </div>
              </div>
            </form>

            {error && (<div className="mt-4 rounded-md bg-red-50 border border-red-100 p-3 text-sm text-red-700">{error}</div>)}
          </section>

          <aside className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
            <h3 className="text-sm font-medium text-slate-700 mb-3">Converted numeric preview</h3>

            <div className="grid grid-cols-2 gap-2 text-sm text-slate-700 mb-4">
              <div className="flex justify-between"><span>pp</span><strong>{converted.pp}</strong></div>
              <div className="flex justify-between"><span>numperlen</span><strong>{converted.numperlen}</strong></div>
              <div className="flex justify-between"><span>fullname(words)</span><strong>{converted.fullname_words}</strong></div>
              <div className="flex justify-between"><span>numperlenf</span><strong>{converted.numperlenf}</strong></div>
              <div className="flex justify-between"><span>nameeq</span><strong>{converted.nameeq}</strong></div>
              <div className="flex justify-between"><span>deslen</span><strong>{converted.deslen}</strong></div>
              <div className="flex justify-between"><span>exturl</span><strong>{converted.exturl_flag}</strong></div>
              <div className="flex justify-between"><span>privorpub</span><strong>{converted.privorpub}</strong></div>
              <div className="flex justify-between"><span>postnum</span><strong>{converted.postnum.toLocaleString()}</strong></div>
              <div className="flex justify-between"><span>followers</span><strong>{converted.followers.toLocaleString()}</strong></div>
              <div className="flex justify-between"><span>follows</span><strong>{converted.follows.toLocaleString()}</strong></div>
            </div>

            <div className="flex gap-2">
              <button className="flex-1 py-2 rounded-lg border border-slate-200 bg-white text-sm" onClick={() => { navigator.clipboard?.writeText(prettyJSONInput()); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
                {copied ? 'Copied!' : 'Copy JSON input'}
              </button>

              <button className="py-2 px-3 rounded-lg bg-slate-100 text-sm" onClick={() => copyInputToClipboard()}>
                Copy pretty
              </button>
            </div>

            <div className="mt-4">
              <h4 className="text-sm font-medium text-slate-700">Last result</h4>
              {result ? (
                <div className="mt-2 p-3 rounded-lg border border-slate-100 bg-emerald-50">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm text-slate-700">Prediction</div>
                      <div className="mt-1 text-lg font-semibold">
                        {result.label ? (
                          result.label === 'Fake' ? (
                            <span className="inline-block px-3 py-1 rounded-full bg-red-600 text-white text-sm">Fake Account</span>
                          ) : (
                            <span className="inline-block px-3 py-1 rounded-full bg-emerald-600 text-white text-sm">Real Account</span>
                          )
                        ) : (
                          // fallback to numeric
                          (Number(result.realorfake) === 1) ? (
                            <span className="inline-block px-3 py-1 rounded-full bg-red-600 text-white text-sm">Fake Account</span>
                          ) : (
                            <span className="inline-block px-3 py-1 rounded-full bg-emerald-600 text-white text-sm">Real Account</span>
                          )
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 text-right">
                      <div>Model input (vector)</div>
                      <pre className="mt-1 text-[11px] text-slate-600 bg-white p-2 rounded break-words">{JSON.stringify(result.input)}</pre>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2 text-sm text-slate-400">No prediction yet — click Predict.</div>
              )}
            </div>

            <div className="mt-4 text-xs text-slate-400">Tip: type text fields and use sliders for quick values. The UI shows the numeric vector sent to your model.</div>
          </aside>
        </main>
      </div>
    </div>
  )
}
