export const Footer: React.FC = () => {
  return (
    <footer id="contacto" className="footer-section py-5">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="footer-brand mb-3 d-flex align-items-center gap-3">
              <div className="brand-logo-footer">
                <img 
                  src="/logo.png" 
                  alt="Brittany Salon" 
                  width="60" 
                  height="60"
                  className="rounded-circle"
                />
              </div>
              <div>
                <span className="brand-name-footer">Brittany</span>
                <small className="brand-subtitle-footer d-block">SALON</small>
              </div>
            </div>
            <p className="footer-description">
              Tu destino de belleza y estilo. Profesionales dedicados a realizar tu imagen con servicios de primera calidad.
            </p>
          </div>
          
          <div className="col-lg-4">
            <h4 className="footer-title">Información de Contacto</h4>
            <div className="contact-info">
              <div className="contact-item">
                <span className="contact-icon">📍</span>
                <div>
                  <p className="mb-0">Direccion</p>
                </div>
              </div>
              <div className="contact-item">
                <span className="contact-icon">📞</span>
                <p className="mb-0">numero</p>
              </div>
              <div className="contact-item">
                <span className="contact-icon">✉️</span>
                <p className="mb-0">correo</p>
              </div>
              <div className="contact-item">
                <span className="contact-icon">🕐</span>
                <div>
                  <p className="mb-0">Lunes - Viernes: 9:00 AM - 8:00 PM</p>
                  <p className="mb-0">Sábado: 9:00 AM - 6:00 PM</p>
                  <p className="mb-0">Domingo: Cerrado</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-lg-4">
            <h4 className="footer-title">Nuestra Ubicación</h4>
            <div className="map-placeholder">
        <iframe src="https://www.google.com/maps/embed?pb=!1m10!1m8!1m3!1d270.9991745476027!2d-83.75601678910532!3d10.1862236823736!3m2!1i1024!2i768!4f13.1!5e1!3m2!1ses-419!2scr!4v1769455559766!5m2!1ses-419!2scr" 
                width="100%"
                height="250"
                style={{ border: 0, borderRadius: '8px' }}
                allowFullScreen
                loading="lazy"
              ></iframe>
            </div>
          </div>
        </div>
        
        <hr className="my-4" />
        
        <div className="text-center">
          <p className="mb-0 footer-copyright">
            © 2026 Brittany Salon
          </p>
        </div>
      </div>
    </footer>
  );
};
