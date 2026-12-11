import logo from './codekarke.svg'

export const brandName = 'CodeKarke AI'

export function Brand() {
  return (
    <a className="brand" href="#home">
      <img className="brand-icon" src={logo} alt="" width="40" height="40" />
      <span>{brandName}</span>
    </a>
  )
}
