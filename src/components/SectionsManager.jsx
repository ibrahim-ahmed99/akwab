import { useEffect, useState } from 'react'
import {
  Monitor, BarChart3, Percent, Coffee, MessageSquareQuote, Layers,
  Edit2, X, Link, Type, AlignLeft, Tag, Loader2, Phone, CalendarClock,
  Search, Plus, Trash2, ArrowUp, ArrowDown, Package, Images, Eye, EyeOff,
  CheckCircle2, ListOrdered, Lock,
} from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { useDebounced } from '../hooks/useDebounced'
import StateBlock from '../components/StateBlock'
import FormError from '../components/FormError'
import ImageUploader from '../components/ImageUploader'
import { listHomeSections, updateHomeSection, setHomeSectionActive } from '../services/settings'
import { listProducts } from '../services/products'
import { relativeTime, money } from '../services/format'

/* Presentation only — the sections, fields, labels and data all come from the API. */
const SECTION_STYLE = {
  hero:         { icon: Monitor,            iconBg: 'p-bg-1', iconColor: '#E0478A' },
  stats:        { icon: BarChart3,          iconBg: 'p-bg-2', iconColor: '#89B8D8' },
  sale:         { icon: Percent,            iconBg: 'p-bg-3', iconColor: '#C8A84B' },
  wholesale:    { icon: Coffee,             iconBg: 'p-bg-4', iconColor: '#6B4E6E' },
  testimonials: { icon: MessageSquareQuote, iconBg: 'p-bg-5', iconColor: '#2f8f68' },
  orderConfirmation: { icon: CheckCircle2,   iconBg: 'p-bg-1', iconColor: '#E0478A' },
  orderSteps:        { icon: ListOrdered,    iconBg: 'p-bg-2', iconColor: '#89B8D8' },
}
const FALLBACK_STYLE = { icon: Layers, iconBg: 'p-bg-1', iconColor: '#E0478A' }

/** Simple fields sit two per row; list-like fields take the full modal width. */
const WIDE_TYPES = ['textarea', 'products', 'images', 'stats', 'showcase', 'list']

const FIELD_ICON = {
  url: Link, phone: Phone, datetime: CalendarClock, textarea: AlignLeft,
  products: Package, images: Images, stats: BarChart3, showcase: Images, list: ListOrdered,
}

/** Whether a field counts as filled for the card's progress bar. */
const isFilled = (field, value) => {
  if (Array.isArray(value)) {
    if (field.type === 'stats') return value.length > 0 && value.every(r => (r.num ?? '').trim() && (r.lbl ?? '').trim())
    return value.length > 0
  }
  return (value ?? '').toString().trim() !== ''
}

/**
 * Edits one storefront page's dashboard-managed sections: a card per section
 * (with its show/hide switch) and a large editor modal built from the field
 * schema the API returns.
 */
export default function SectionsManager({ page, title, subtitle }) {
  const sections = useApi(() => listHomeSections(page), [page])

  const [active, setActive]     = useState(null)
  const [formData, setFormData] = useState({})
  const [picked, setPicked]     = useState({})
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState(null)
  const [toggling, setToggling] = useState(null)

  const items = sections.data ?? []

  const openEdit = (section) => {
    setActive(section)
    setFormData(structuredClone(section.data))
    setPicked({ ...(section.products ?? {}) })
    setError(null)
  }

  const close = () => { if (!saving) setActive(null) }

  // Esc closes the editor.
  useEffect(() => {
    if (!active) return undefined
    const onKey = (e) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await updateHomeSection(active.id, formData)
      setActive(null)
      sections.reload()
    } catch (err) {
      const details = err.errors ? Object.values(err.errors).flat().join(' — ') : ''
      setError(details || err.message)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (section) => {
    if (toggling) return
    setToggling(section.id)
    try {
      await setHomeSectionActive(section.id, !section.active)
      sections.reload()
    } catch (err) {
      alert(err.message)
    } finally {
      setToggling(null)
    }
  }

  const setField = (key, value) => setFormData(prev => ({ ...prev, [key]: value }))
  const activeCount = items.filter(s => s.active).length

  return (
    <div>
      <div className="page-header">
        <div className="page-header-text">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {items.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--brand-ink-soft)' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
            {activeCount} قسم ظاهر
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--brand-line)', display: 'inline-block', marginRight: 6 }} />
            {items.length - activeCount} مخفي
          </div>
        )}
      </div>

      <div className="section-cards-grid">
        <StateBlock
          loading={sections.loading} error={sections.error} onRetry={sections.reload}
          isEmpty={!items.length} emptyLabel="لا توجد أقسام"
        >
          {items.map((section, i) => (
            <SectionCard
              key={section.id}
              order={i + 1}
              section={section}
              toggling={toggling === section.id}
              onEdit={() => openEdit(section)}
              onToggle={() => toggleActive(section)}
            />
          ))}
        </StateBlock>
      </div>

      {active && (() => {
        const style = SECTION_STYLE[active.id] ?? FALLBACK_STYLE
        const Icon = style.icon
        const filled = active.fields.filter(f => isFilled(f, formData[f.key])).length
        return (
          <div className="modal-overlay" onClick={close}>
            <div onClick={e => e.stopPropagation()} style={{
              background: '#fff', borderRadius: 'var(--radius-brand)',
              width: '100%', maxWidth: 1100, height: '92vh',
              display: 'flex', flexDirection: 'column',
              boxShadow: 'var(--shadow-lg)', animation: 'modalIn 0.22s cubic-bezier(0.34,1.56,0.64,1)', overflow: 'hidden',
            }}>
              {/* Header */}
              <div style={{ padding: '20px 28px', borderBottom: '2px solid var(--brand-line)', display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
                <div className={style.iconBg} style={{ width: 48, height: 48, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={22} color={style.iconColor} />
                </div>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 19 }}>تعديل — {active.title}</h2>
                  <p style={{ fontSize: 12.5, color: 'var(--brand-ink-soft)', marginTop: 3, fontFamily: 'Cairo' }}>{active.description}</p>
                </div>
                <span style={{
                  background: active.active ? '#dcfce7' : 'var(--brand-cream)',
                  color: active.active ? '#15803d' : 'var(--brand-ink-soft)',
                  borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700,
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                }}>
                  {active.active ? <Eye size={13} /> : <EyeOff size={13} />}
                  {active.active ? 'ظاهر في الموقع' : 'مخفي من الموقع'}
                </span>
                <button onClick={close} style={{
                  background: 'var(--brand-cream)', border: '1.5px solid var(--brand-line)',
                  borderRadius: 10, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <X size={18} color="var(--brand-ink-soft)" />
                </button>
              </div>

              {/* Body */}
              <div style={{ overflowY: 'auto', padding: '24px 28px', flex: 1 }}>
                {error && <FormError message={error} />}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '4px 22px' }}>
                  {active.fields.map(field => (
                    <div key={field.key} style={WIDE_TYPES.includes(field.type) ? { gridColumn: '1 / -1' } : undefined}>
                      <Field
                        field={field}
                        value={formData[field.key]}
                        onChange={v => setField(field.key, v)}
                        picked={picked[field.key] ?? []}
                        onPicked={list => setPicked(prev => ({ ...prev, [field.key]: list }))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div style={{ padding: '14px 28px', borderTop: '2px solid var(--brand-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--brand-cream)', flexShrink: 0 }}>
                <span style={{ fontSize: 12, color: 'var(--brand-ink-soft)' }}>
                  {filled} / {active.fields.length} حقول مكتملة
                </span>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-outline" onClick={close} disabled={saving}>إلغاء</button>
                  <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    {saving
                      ? <><Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> جاري الحفظ...</>
                      : 'حفظ التعديلات'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}

/* ─── SectionCard ─── */
function SectionCard({ section, order, onEdit, onToggle, toggling }) {
  const style   = SECTION_STYLE[section.id] ?? FALLBACK_STYLE
  const Icon    = style.icon
  const total   = section.fields.length
  const filled  = section.fields.filter(f => isFilled(f, section.data[f.key])).length
  const percent = total > 0 ? Math.round((filled / total) * 100) : 0

  return (
    <div className="card" style={{
      padding: '20px 22px', display: 'flex', flexDirection: 'column',
      opacity: section.active ? 1 : 0.7, transition: 'opacity 0.2s',
    }}>
      {/* Visibility switch — essential sections always show */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        {section.toggleable === false ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--brand-ink-soft)' }}>
            <Lock size={13} /> قسم أساسي — يظهر دائماً
          </span>
        ) : (<>
        <button
          type="button" role="switch" aria-checked={section.active}
          onClick={toggling ? undefined : onToggle}
          title={section.active ? 'إخفاء القسم من الموقع' : 'إظهار القسم في الموقع'}
          style={{
            width: 42, height: 24, borderRadius: 999, border: 'none', padding: 3, flexShrink: 0,
            background: section.active ? 'var(--brand-pink)' : 'var(--brand-line)',
            display: 'flex', justifyContent: section.active ? 'flex-start' : 'flex-end',
            cursor: toggling ? 'default' : 'pointer', transition: 'background 0.2s',
          }}
        >
          <span style={{
            width: 18, height: 18, borderRadius: '50%', background: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,.2)',
          }}>
            {toggling && <Loader2 size={11} color="var(--brand-pink)" style={{ animation: 'spin 1s linear infinite' }} />}
          </span>
        </button>
        <span style={{ fontSize: 12, fontWeight: 700, color: section.active ? 'var(--brand-pink)' : 'var(--brand-ink-soft)' }}>
          {section.active ? 'ظاهر في الموقع' : 'مخفي من الموقع'}
        </span>
        </>)}
        <span style={{
          marginRight: 'auto', background: 'var(--brand-cream)', color: 'var(--brand-ink-soft)',
          borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 700,
        }}>
          القسم {order}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 14 }}>
        <div className={style.iconBg} style={{ width: 46, height: 46, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={20} color={style.iconColor} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'Amiri, serif', fontWeight: 700, fontSize: 16, color: 'var(--brand-ink)', marginBottom: 4 }}>{section.title}</div>
          <div style={{ fontSize: 12, color: 'var(--brand-ink-soft)', lineHeight: 1.6 }}>{section.description}</div>
        </div>
      </div>

      <div style={{ height: '1.5px', background: 'var(--brand-line)', marginBottom: 14 }} />

      <div style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
          <span style={{ fontSize: 12, color: 'var(--brand-ink-soft)', fontWeight: 600 }}>{filled} / {total} حقول</span>
          <span style={{ fontSize: 12, fontWeight: 800, color: percent === 100 ? '#15803d' : percent >= 50 ? '#C8A84B' : 'var(--error)' }}>{percent}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{
            width: `${percent}%`,
            background: percent === 100 ? 'linear-gradient(90deg,#16a34a,#15803d)' : percent >= 50 ? 'linear-gradient(90deg,#C8A84B,#a8893a)' : 'linear-gradient(90deg,#E0478A,#cc3a7a)',
          }} />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
        <span style={{ fontSize: 12, color: 'var(--brand-ink-soft)' }}>{relativeTime(section.updated_at)}</span>
        <button onClick={onEdit} style={{
          display: 'flex', alignItems: 'center', gap: 7,
          padding: '8px 18px', borderRadius: 10, border: 'none',
          background: '#1e3a2f', color: '#fff', fontFamily: 'Cairo', fontWeight: 700, fontSize: 13, transition: 'background 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.background = '#16a34a'}
          onMouseLeave={e => e.currentTarget.style.background = '#1e3a2f'}
        >
          <Edit2 size={14} /> تعديل
        </button>
      </div>
    </div>
  )
}

/* ─── Field: picks the editor for a field type ─── */
function Field({ field, value, onChange, picked, onPicked }) {
  const Icon = FIELD_ICON[field.type] ?? (field.key === 'badge' ? Tag : Type)

  const label = (
    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <Icon size={13} color="var(--brand-pink)" /> {field.label}
      {field.max && Array.isArray(value) && (
        <span style={{ fontSize: 11, color: 'var(--brand-ink-soft)', fontWeight: 500 }}>({value.length}/{field.max})</span>
      )}
    </label>
  )
  const hint = field.hint && (
    <div style={{ fontSize: 11.5, color: 'var(--brand-ink-soft)', marginTop: 6, lineHeight: 1.6 }}>{field.hint}</div>
  )

  switch (field.type) {
    case 'products':
      return (
        <div className="form-group">
          {label}
          <ProductPicker
            max={field.max ?? 4} placeholder={field.placeholder}
            value={value ?? []} picked={picked}
            onChange={(ids, list) => { onChange(ids); onPicked(list) }}
          />
          {hint}
        </div>
      )

    case 'images':
      return (
        <div className="form-group">
          <ImageUploader
            label={field.label} folder="home" multiple max={field.max ?? 20}
            value={value ?? []} onChange={onChange}
          />
          {hint}
        </div>
      )

    case 'stats':
      return (
        <div className="form-group">
          {label}
          <StatsEditor count={field.count ?? 4} value={value ?? []} onChange={onChange} />
          {hint}
        </div>
      )

    case 'showcase':
      return (
        <div className="form-group">
          {label}
          <ShowcaseEditor max={field.max ?? 16} value={value ?? []} onChange={onChange} />
          {hint}
        </div>
      )

    case 'list':
      return (
        <div className="form-group">
          {label}
          <ListEditor max={field.max ?? 10} placeholder={field.placeholder} value={value ?? []} onChange={onChange} />
          {hint}
        </div>
      )

    case 'textarea':
      return (
        <div className="form-group">
          {label}
          <textarea className="form-control" rows={3}
            placeholder={field.placeholder} value={value ?? ''}
            onChange={e => onChange(e.target.value)}
            style={{ resize: 'vertical', minHeight: 84 }}
          />
          {hint}
        </div>
      )

    case 'datetime':
      return (
        <div className="form-group">
          {label}
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="form-control" type="datetime-local"
              value={(value ?? '').slice(0, 16)}
              onChange={e => onChange(e.target.value)}
              style={{ direction: 'ltr', textAlign: 'left' }}
            />
            {value && (
              <button type="button" className="btn btn-outline" onClick={() => onChange('')}>مسح</button>
            )}
          </div>
          {hint}
        </div>
      )

    default: {
      const ltr = field.type === 'url' || field.type === 'phone'
      return (
        <div className="form-group">
          {label}
          <input className="form-control"
            type={field.type === 'phone' ? 'tel' : 'text'}
            placeholder={field.placeholder} value={value ?? ''}
            onChange={e => onChange(e.target.value)}
            style={ltr ? { direction: 'ltr', textAlign: 'left' } : undefined}
          />
          {hint}
        </div>
      )
    }
  }
}

/* ─── ProductPicker: search the catalogue, pick up to `max`, reorder ─── */
function ProductPicker({ value, picked, onChange, max, placeholder }) {
  const [search, setSearch] = useState('')
  const term = useDebounced(search.trim(), 350)
  const results = useApi(() => listProducts({ search: term, per_page: 8 }), [term])

  // `picked` holds display data for the selected ids (from the API, then from search hits).
  const byId = new Map(picked.map(p => [p.id, p]))
  const selected = value.map(id => byId.get(id) ?? { id, name: `#${id}` })
  const full = value.length >= max

  const add = (product) => {
    if (full || value.includes(product.id)) return
    const entry = {
      id: product.id, name: product.name, price: product.price, old_price: product.old_price,
      is_active: product.is_active, main_image_url: product.main_image_url,
    }
    onChange([...value, product.id], [...selected, entry])
  }
  const removeAt = (i) => onChange(value.filter((_, idx) => idx !== i), selected.filter((_, idx) => idx !== i))
  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= value.length) return
    const ids = [...value]; const list = [...selected]
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    ;[list[i], list[j]] = [list[j], list[i]]
    onChange(ids, list)
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
      {/* Selected */}
      <div style={{ border: '1.5px solid var(--brand-line)', borderRadius: 14, padding: 12, background: 'var(--brand-cream)' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-ink-soft)', marginBottom: 10 }}>
          المختارة — تظهر بنفس هذا الترتيب
        </div>
        {selected.length === 0 && (
          <div style={{ fontSize: 12.5, color: 'var(--brand-ink-soft)', padding: '18px 0', textAlign: 'center' }}>
            لم يتم اختيار منتجات بعد — القسم لن يعرض كروت منتجات
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {selected.map((p, i) => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', borderRadius: 12, padding: 8, border: '1.5px solid var(--brand-line)' }}>
              <span style={{ width: 22, textAlign: 'center', fontWeight: 800, color: 'var(--brand-pink)', fontSize: 13 }}>{i + 1}</span>
              <ProductThumb url={p.main_image_url} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                <div style={{ fontSize: 12, color: 'var(--brand-ink-soft)' }}>
                  {p.price != null && money(p.price)}
                  {p.old_price > p.price && <span style={{ textDecoration: 'line-through', marginRight: 6 }}>{money(p.old_price)}</span>}
                  {p.is_active === false && <span style={{ color: 'var(--error)', fontWeight: 700, marginRight: 6 }}>· غير مفعّل</span>}
                </div>
              </div>
              <IconBtn title="لأعلى" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp size={14} /></IconBtn>
              <IconBtn title="لأسفل" onClick={() => move(i, 1)} disabled={i === selected.length - 1}><ArrowDown size={14} /></IconBtn>
              <IconBtn title="إزالة" onClick={() => removeAt(i)} danger><Trash2 size={14} /></IconBtn>
            </div>
          ))}
        </div>
      </div>

      {/* Search */}
      <div style={{ border: '1.5px solid var(--brand-line)', borderRadius: 14, padding: 12 }}>
        <div style={{ position: 'relative', marginBottom: 10 }}>
          <Search size={15} color="var(--brand-ink-soft)" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input className="form-control" value={search} placeholder={placeholder || 'ابحث باسم المنتج'}
            onChange={e => setSearch(e.target.value)} style={{ paddingRight: 36 }} />
        </div>
        {full && (
          <div style={{ fontSize: 12, color: '#a8893a', fontWeight: 700, marginBottom: 8 }}>
            وصلت للحد الأقصى ({max}) — احذف منتجاً لإضافة آخر
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
          {results.loading && <div style={{ textAlign: 'center', padding: 16 }}><Loader2 size={18} color="var(--brand-pink)" style={{ animation: 'spin 1s linear infinite' }} /></div>}
          {results.error && <div style={{ fontSize: 12, color: 'var(--error)' }}>{results.error.message}</div>}
          {!results.loading && (results.data ?? []).length === 0 && (
            <div style={{ fontSize: 12.5, color: 'var(--brand-ink-soft)', textAlign: 'center', padding: 16 }}>لا توجد نتائج</div>
          )}
          {!results.loading && (results.data ?? []).map(p => {
            const chosen = value.includes(p.id)
            return (
              <button key={p.id} type="button" onClick={() => add(p)} disabled={chosen || full}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 12, textAlign: 'right',
                  border: '1.5px solid var(--brand-line)', background: chosen ? 'var(--brand-pink-softer, #fdeef5)' : '#fff',
                  cursor: chosen || full ? 'default' : 'pointer', opacity: !chosen && full ? 0.55 : 1, fontFamily: 'Cairo',
                }}>
                <ProductThumb url={p.main_image_url} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--brand-ink-soft)' }}>
                    {money(p.price)}
                    {p.old_price > p.price && <span style={{ textDecoration: 'line-through', marginRight: 6 }}>{money(p.old_price)}</span>}
                    {!p.is_active && <span style={{ color: 'var(--error)', fontWeight: 700, marginRight: 6 }}>· غير مفعّل</span>}
                  </div>
                </div>
                {chosen
                  ? <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand-pink)' }}>مختار</span>
                  : <Plus size={16} color="var(--brand-pink)" />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ProductThumb({ url }) {
  return (
    <div style={{ width: 42, height: 42, borderRadius: 10, overflow: 'hidden', background: 'var(--brand-cream)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {url ? <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Package size={18} color="var(--brand-ink-soft)" />}
    </div>
  )
}

function IconBtn({ children, onClick, disabled, danger, title }) {
  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} style={{
      width: 30, height: 30, borderRadius: 8, flexShrink: 0,
      border: '1.5px solid var(--brand-line)', background: '#fff',
      color: danger ? 'var(--error)' : 'var(--brand-ink)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      opacity: disabled ? 0.35 : 1, cursor: disabled ? 'default' : 'pointer',
    }}>
      {children}
    </button>
  )
}

/* ─── StatsEditor: a fixed number of {num, lbl} rows ─── */
function StatsEditor({ count, value, onChange }) {
  const rows = Array.from({ length: count }, (_, i) => value[i] ?? { num: '', lbl: '' })
  const update = (i, key, v) => onChange(rows.map((r, idx) => (idx === i ? { ...r, [key]: v } : r)))

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
      {rows.map((row, i) => (
        <div key={i} style={{ border: '1.5px solid var(--brand-line)', borderRadius: 14, padding: 14, background: 'var(--brand-cream)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ width: 24, height: 24, borderRadius: 7, background: 'var(--brand-pink)', color: '#fff', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
            <span style={{ fontSize: 12.5, fontWeight: 700 }}>الرقم {i + 1}</span>
          </div>
          <label className="form-label" style={{ fontSize: 12 }}>الرقم</label>
          <input className="form-control" value={row.num} placeholder="مثال: +١٢ ألف"
            onChange={e => update(i, 'num', e.target.value)} style={{ marginBottom: 10, fontWeight: 700 }} />
          <label className="form-label" style={{ fontSize: 12 }}>العنوان</label>
          <input className="form-control" value={row.lbl} placeholder="مثال: عميل سعيد"
            onChange={e => update(i, 'lbl', e.target.value)} />
        </div>
      ))}
    </div>
  )
}

/* ─── ShowcaseEditor: rows of {img, name, type} ─── */
function ShowcaseEditor({ max, value, onChange }) {
  const update = (i, key, v) => onChange(value.map((r, idx) => (idx === i ? { ...r, [key]: v } : r)))
  const removeAt = (i) => onChange(value.filter((_, idx) => idx !== i))
  const add = () => onChange([...value, { img: '', name: '', type: '' }])

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
        {value.map((row, i) => (
          <div key={i} style={{ border: '1.5px solid var(--brand-line)', borderRadius: 14, padding: 12, background: 'var(--brand-cream)', position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700 }}>نموذج {i + 1}</span>
              <IconBtn title="حذف النموذج" onClick={() => removeAt(i)} danger><Trash2 size={14} /></IconBtn>
            </div>
            <ImageUploader folder="home" value={row.img || null} onChange={img => update(i, 'img', img ?? '')} />
            <input className="form-control" value={row.name} placeholder="الاسم — مثال: كافيه النخبة"
              onChange={e => update(i, 'name', e.target.value)} style={{ marginBottom: 8 }} />
            <input className="form-control" value={row.type} placeholder="النوع — مثال: كافيه"
              onChange={e => update(i, 'type', e.target.value)} />
            {!row.img && <div style={{ fontSize: 11.5, color: 'var(--error)', marginTop: 6, fontWeight: 600 }}>الصورة مطلوبة</div>}
          </div>
        ))}

        {value.length < max && (
          <button type="button" onClick={add} style={{
            border: '2px dashed var(--brand-line)', borderRadius: 14, background: '#fff', minHeight: 200,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
            color: 'var(--brand-pink)', fontFamily: 'Cairo', fontWeight: 700, fontSize: 13, cursor: 'pointer',
          }}>
            <Plus size={22} /> إضافة نموذج
          </button>
        )}
      </div>
    </div>
  )
}

/* ─── ListEditor: ordered text rows (add, remove, reorder) ─── */
function ListEditor({ max, value, onChange, placeholder }) {
  const update = (i, v) => onChange(value.map((r, idx) => (idx === i ? v : r)))
  const removeAt = (i) => onChange(value.filter((_, idx) => idx !== i))
  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {value.map((row, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--brand-pink-softer, #fdeef5)', color: 'var(--brand-pink)', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
          <input className="form-control" value={row} placeholder={placeholder}
            onChange={e => update(i, e.target.value)} />
          <IconBtn title="لأعلى" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp size={14} /></IconBtn>
          <IconBtn title="لأسفل" onClick={() => move(i, 1)} disabled={i === value.length - 1}><ArrowDown size={14} /></IconBtn>
          <IconBtn title="حذف" onClick={() => removeAt(i)} danger><Trash2 size={14} /></IconBtn>
        </div>
      ))}

      {value.length < max && (
        <button type="button" onClick={() => onChange([...value, ''])} style={{
          border: '2px dashed var(--brand-line)', borderRadius: 12, background: '#fff', padding: '10px 0',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          color: 'var(--brand-pink)', fontFamily: 'Cairo', fontWeight: 700, fontSize: 13, cursor: 'pointer',
        }}>
          <Plus size={16} /> إضافة خطوة
        </button>
      )}
    </div>
  )
}
