import React from 'react';

export default function AuthModal() {
  return (
    <div className="auth" id="auth">
      <div className="auth-card">
        <button type="button" className="link-btn auth-back" data-back>← Kembali</button>
        <h1 className="auth-logo">VocalSign</h1>
        <p className="auth-sub">Gesture-Controlled Music Studio</p>

        <form id="form-signin" noValidate>
          <h2>Masuk</h2>
          <label className="field">
            Email
            <input id="si-email" type="email" autoComplete="email" placeholder="nama@gmail.com" required />
            <small className="field-err" data-err="si-email" />
          </label>
          <label className="field">
            Kata sandi
            <div className="pw">
              <input id="si-pass" type="password" autoComplete="current-password" required />
              <button type="button" className="pw-toggle" aria-pressed="false">Lihat</button>
            </div>
            <small className="field-err" data-err="si-pass" />
          </label>
          <p className="auth-error" id="si-error" role="alert" />
          <button className="primary-btn auth-submit" type="submit">Masuk</button>
          <p className="auth-switch">
            Belum punya akun? <button type="button" className="link-btn" data-show="signup">Daftar</button>
          </p>
        </form>

        <form id="form-signup" noValidate hidden>
          <h2>Buat akun</h2>
          <label className="field">
            Nama lengkap
            <input id="su-name" type="text" autoComplete="name" maxLength={100} required />
            <small className="field-err" data-err="su-name" />
          </label>
          <label className="field">
            Email
            <input id="su-email" type="email" autoComplete="email" placeholder="nama@gmail.com" required />
            <small className="field-err" data-err="su-email" />
          </label>
          <label className="field">
            Kata sandi
            <div className="pw">
              <input id="su-pass" type="password" autoComplete="new-password" minLength={8} required />
              <button type="button" className="pw-toggle" aria-pressed="false">Lihat</button>
            </div>
            <small className="field-hint">Minimal 8 karakter, ada huruf besar, huruf kecil, dan angka.</small>
            <small className="field-err" data-err="su-pass" />
          </label>
          <label className="field">
            Nomor HP
            <input id="su-phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength={15} placeholder="081234567890" required />
            <small className="field-err" data-err="su-phone" />
          </label>
          <p className="auth-error" id="su-error" role="alert" />
          <p className="auth-notice" id="su-notice" role="status" />
          <button className="primary-btn auth-submit" type="submit">Daftar</button>
          <p className="auth-switch">
            Sudah punya akun? <button type="button" className="link-btn" data-show="signin">Masuk</button>
          </p>
        </form>
      </div>
    </div>
  );
}
