import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Brand } from '../Brand'
import { catalog, categories, levels } from '../courses/catalog'
import { courseHref } from '../java/routes'
import './library.css'

export default function Library() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = catalog.filter((course) => {
    if ((category && course.category !== category) || (level && course.level !== level)) return false
    const text = [course.title, course.description, course.category, ...course.lessons.map((lesson) => lesson.title)].join(' ').toLowerCase()
    return terms.every((term) => text.includes(term))
  })

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <>
      <header className="site-header">
        <div className="container-shell header-inner">
          <Brand />
          <a className="library-link" href="#/learning">My learning</a>
        </div>
      </header>
      <main className="container-shell library-main">
        <h1 ref={title} tabIndex={-1}>Course library</h1>
        <p>Find a skill by course, lesson topic, category or level.</p>
        <div className="library-filters" role="search" aria-label="Filter courses">
          <label>Search courses
            <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label>Category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>Level
            <select value={level} onChange={(event) => setLevel(event.target.value)}>
              <option value="">All levels</option>
              {levels.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <p role="status">{results.length} {results.length === 1 ? 'course' : 'courses'} found</p>
        {results.length ? (
          <div className="library-grid">
            {results.map((course) => (
              <article className="library-card" aria-labelledby={`library-${course.id}`} key={course.id}>
                <p>{course.category} <span aria-hidden="true">·</span> {course.level}</p>
                <h2 id={`library-${course.id}`}>{course.title}</h2>
                <p>{course.description}</p>
                <p>{course.lessons.length} lessons <span aria-hidden="true">·</span> Course project</p>
                <a className="hero-button outline-button" href={courseHref(course.id)} aria-label={`Open ${course.title}`}>
                  Open course <ArrowRight size={16} aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>
        ) : (
          <div className="library-empty">
            <p>Try a different search term or clear the filters.</p>
            <button className="hero-button outline-button" type="button" onClick={() => {
              setQuery('')
              setCategory('')
              setLevel('')
              search.current?.focus()
            }}>Clear filters</button>
          </div>
        )}
      </main>
    </>
  )
}
