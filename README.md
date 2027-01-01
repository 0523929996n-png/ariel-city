# אריאל סיטי
משחק עיר תלת־ממדי בדפדפן. קבצים סטטיים בלבד, בלי התקנות ובלי שלב build.

הרצה מקומית (ואז לפתוח http://localhost:8124):

    python3 -m http.server 8124 --bind 127.0.0.1

- `js/game.js`: כל המשחק. `css/style.css`: עיצוב. `index.html`: המסך והכפתורים.
- `js/app.js`, `sw.js`, `manifest.webmanifest`: התקנה ועבודה בלי רשת.
- `original/ariel-city-restored.html`: המשחק כפי ששוחזר מהייצוא (גרסה 16). לא לערוך, זה הגיבוי.
- ההתקדמות נשמרת רק בדפדפן שבו משחקים (localStorage, מפתח `arielcity`).

## חשבונות ושחקנים אונליין
- `js/net.js`: הרשמה, שמירה בענן ומיקום השחקנים (Firebase). ב־localhost בלי הגדרות הוא עובד במצב בדיקה מקומי.
- `js/config.js`: פרטי החיבור ל־Firebase. כל עוד זה `null`, באתר יש רק בחירת דמות.
- `database.rules.json`: כללי האבטחה. מדביקים אותם ב־Firebase, תחת Realtime Database ואז Rules.
- אין צ'ט בין שחקנים אמיתיים, בכוונה.
