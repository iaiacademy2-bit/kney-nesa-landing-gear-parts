// Welcome / Introduction screen
const { useState } = React;

function WelcomeScreen({ onStart }) {
  return (
    <div className="welcome">
      <div className="welcome-inner">
        <div className="welcome-top">
          <h1 className="welcome-title">
            <span className="title-line-1">כני נסע</span>
            <span className="title-line-2" style={{ color: "rgb(10, 71, 253)" }}>ונעילה גיאומטרית</span>
          </h1>
          <p className="welcome-sub">



          </p>
        </div>

        <div className="welcome-cards">
          <article className="info-card">
            <header>
              <h3>מדוע נעילה גיאומטרית?</h3>
            </header>
            <p>
              כני נסע נושאים את מלוא משקל הכלי בהמראה, נחיתה ובתנועה
              קרקעית. כשל במנגנון הנעילה עלול להוביל לאסון.
            </p>
            <p className="card-quote">
              נעילה <b>גיאומטרית</b> מבטיחה שהכן יישאר נעול גם אם יהיה
              כשל במערכת ההידראולית כך שהבטיחות אינה מותנית במערכת אחת.
            </p>
          </article>

          <article className="info-card accent">
            <header>
              <h3>עיקרון Overcenter</h3>
            </header>
            <p>
              הנעילה מושגת כאשר שני חלקי התומך יוצרים זווית של מעבר ל-180°.
              מצב שבו כוח המנסה לקפל את הכן רק מהדק את הנעילה ומחזק אותה.
            </p>
            <div className="overcenter-svg">
              <svg viewBox="0 0 320 120" width="100%">
                <defs>
                  <marker id="ar1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
                  </marker>
                </defs>
                <g transform="translate(40,30)">
                  <line x1="0" y1="0" x2="50" y2="40" stroke="currentColor" strokeWidth="3" />
                  <line x1="50" y1="40" x2="100" y2="0" stroke="currentColor" strokeWidth="3" />
                  <circle cx="0" cy="0" r="4" fill="currentColor" />
                  <circle cx="50" cy="40" r="4" fill="currentColor" />
                  <circle cx="100" cy="0" r="4" fill="currentColor" />
                  <text x="50" y="68" textAnchor="middle" fontSize="11" fill="currentColor">לפני נעילה</text>
                </g>
                <g transform="translate(180,38)">
                  <line x1="0" y1="0" x2="50" y2="-2" stroke="#1C48F0" strokeWidth="3" />
                  <line x1="50" y1="-2" x2="100" y2="0" stroke="#1C48F0" strokeWidth="3" />
                  <circle cx="0" cy="0" r="4" fill="#1C48F0" />
                  <circle cx="50" cy="-2" r="4" fill="#1C48F0" />
                  <circle cx="100" cy="0" r="4" fill="#1C48F0" />
                  <text x="50" y="60" textAnchor="middle" fontSize="11" fill="#1C48F0" data-comment-anchor="ac1dfd6c14-text-64-19">נעול · Overcenter</text>
                  <path d="M 50 -8 Q 50 -16 56 -14" stroke="#1C48F0" fill="none" markerEnd="url(#ar1)" strokeWidth="1.5" />
                </g>
              </svg>
            </div>
          </article>

        </div>

        <div className="welcome-cta">
          <button className="start-btn" onClick={onStart} style={{ color: "rgb(255, 255, 255)", backgroundColor: "rgb(28, 72, 240)" }}>
            <span>התחילו ללמוד</span>
          </button>
          <p className="cta-hint"></p>
        </div>

        <footer className="welcome-foot">
          <span></span>
          <span className="dot"></span>
          <span></span>
        </footer>
      </div>
    </div>);

}

window.WelcomeScreen = WelcomeScreen;