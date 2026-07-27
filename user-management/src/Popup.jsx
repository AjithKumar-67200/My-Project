function Popup({ title, onClose, children }) {
  return (
    <div className="popup-bg" onClick={onClose}>
      <div className="popup" onClick={(e) => e.stopPropagation()}>
        <div className="popup-top">
          <h3>{title}</h3>
          <button type="button" className="popup-x" onClick={onClose}>
            X
          </button>
        </div>
        <div className="popup-body">{children}</div>
      </div>
    </div>
  )
}

export default Popup
