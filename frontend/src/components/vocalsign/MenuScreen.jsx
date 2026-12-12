import React from 'react';

export default function MenuScreen() {
  return (
    <section className="menu screen" id="menu">
      <div className="menu-card">
        <div className="l-brand menu-brand">
          <img src="/assets/logo-icon.png" alt="" width="36" height="36" />
          <span>VocalSign</span>
        </div>
        <span className="mascot hoverable menu-mascot" data-mood="standby">
          <img className="m-standby" src="/assets/vocalsign_bird_standby.svg" alt="Maskot burung VocalSign" />
          <img className="m-grooving" src="/assets/vocalsign_bird_grooving.svg" alt="" />
          <img className="m-diam" src="/assets/vocalsign_bird_mute.svg" alt="" />
        </span>
        <p id="menu-greeting" className="menu-greeting">Halo!</p>
        <p className="menu-sub">Akunmu sudah siap. Langsung mulai main atau intip panduan gestur dulu.</p>
        <div className="menu-actions">
          <button className="start-btn" type="button" data-go="app">
            <svg className="ic" aria-hidden="true"><use href="#i-play" /></svg>
            Mulai main
          </button>
          <button className="outline-btn" type="button" data-go="tutorial">Lihat panduan gestur</button>
        </div>
        <button className="link-btn menu-signout" type="button" id="menu-signout">Keluar dari akun</button>
      </div>
    </section>
  );
}
