(() => {
  "use strict";
  const STORAGE = "aimonster-interface-language-v1";
  const languages = [
    ["en", "English"], ["ru", "Русский"], ["fr", "Français"], ["de", "Deutsch"],
    ["es", "Español"], ["pt-BR", "Português (Brasil)"], ["it", "Italiano"], ["nl", "Nederlands"],
    ["pl", "Polski"], ["uk", "Українська"], ["tr", "Türkçe"], ["ja", "日本語"],
    ["zh-CN", "简体中文"], ["ko", "한국어"], ["ar", "العربية"], ["hi", "हिन्दी"],
    ["sv", "Svenska"], ["cs", "Čeština"], ["ro", "Română"], ["vi", "Tiếng Việt"]
  ];
  const en = {
    "nav.new":"New", "nav.models":"Models", "nav.providers":"Providers", "nav.plugins":"Plugins",
    "nav.agent":"Agent", "nav.connectTools":"Connect tools", "nav.activity":"Activity",
    "nav.projects":"Projects", "nav.library":"Library", "nav.chats":"Chats",
    "menu.settings":"Settings", "menu.overview":"Overview", "menu.routerStatus":"Router status",
    "menu.language":"Language", "menu.themeDark":"Dark theme", "menu.themeLight":"Light theme",
    "menu.source":"Source code on GitHub", "widget.activate":"Click once to activate notifications",
    "page.settings":"Settings", "page.overview":"Overview", "page.routerStatus":"Router status",
    "page.models":"Models", "page.providers":"Providers", "page.plugins":"Plugins",
    "page.agent":"Agent", "page.activity":"Activity", "page.projects":"Projects", "page.library":"Library",
    "common.newChat":"New chat", "common.search":"Search", "common.refresh":"Refresh", "common.clearChats":"Clear chats"
  };
  const translations = {
    en,
    ru: {
      "nav.new":"Новый чат","nav.models":"Модели","nav.providers":"Провайдеры","nav.plugins":"Плагины","nav.agent":"Агент","nav.connectTools":"Подключить инструменты","nav.activity":"Активность","nav.projects":"Проекты","nav.library":"Библиотека","nav.chats":"Чаты",
      "menu.settings":"Настройки","menu.overview":"Обзор","menu.routerStatus":"Статус роутера","menu.language":"Язык","menu.themeDark":"Тёмная тема","menu.themeLight":"Светлая тема","menu.source":"Исходный код на GitHub","widget.activate":"Нажмите один раз, чтобы активировать уведомления",
      "page.settings":"Настройки","page.overview":"Обзор","page.routerStatus":"Статус роутера","page.models":"Модели","page.providers":"Провайдеры","page.plugins":"Плагины","page.agent":"Агент","page.activity":"Активность","page.projects":"Проекты","page.library":"Библиотека",
      "common.newChat":"Новый чат","common.search":"Поиск","common.refresh":"Обновить","common.clearChats":"Очистить чаты"
    },
    fr: {
      "nav.new":"Nouveau chat","nav.models":"Modèles","nav.providers":"Fournisseurs","nav.plugins":"Plugins","nav.agent":"Agent","nav.connectTools":"Connecter des outils","nav.activity":"Activité","nav.projects":"Projets","nav.library":"Bibliothèque","nav.chats":"Discussions",
      "menu.settings":"Paramètres","menu.overview":"Vue d’ensemble","menu.routerStatus":"État du routeur","menu.language":"Langue","menu.themeDark":"Thème sombre","menu.themeLight":"Thème clair","menu.source":"Code source sur GitHub","widget.activate":"Cliquez une fois pour activer les notifications",
      "page.settings":"Paramètres","page.overview":"Vue d’ensemble","page.routerStatus":"État du routeur","page.models":"Modèles","page.providers":"Fournisseurs","page.plugins":"Plugins","page.agent":"Agent","page.activity":"Activité","page.projects":"Projets","page.library":"Bibliothèque",
      "common.newChat":"Nouveau chat","common.search":"Rechercher","common.refresh":"Actualiser","common.clearChats":"Effacer les discussions"
    },
    de: {
      "nav.new":"Neuer Chat","nav.models":"Modelle","nav.providers":"Anbieter","nav.plugins":"Plugins","nav.agent":"Agent","nav.connectTools":"Tools verbinden","nav.activity":"Aktivität","nav.projects":"Projekte","nav.library":"Bibliothek","nav.chats":"Chats",
      "menu.settings":"Einstellungen","menu.overview":"Übersicht","menu.routerStatus":"Router-Status","menu.language":"Sprache","menu.themeDark":"Dunkles Design","menu.themeLight":"Helles Design","menu.source":"Quellcode auf GitHub","widget.activate":"Einmal klicken, um Benachrichtigungen zu aktivieren",
      "page.settings":"Einstellungen","page.overview":"Übersicht","page.routerStatus":"Router-Status","page.models":"Modelle","page.providers":"Anbieter","page.plugins":"Plugins","page.agent":"Agent","page.activity":"Aktivität","page.projects":"Projekte","page.library":"Bibliothek",
      "common.newChat":"Neuer Chat","common.search":"Suchen","common.refresh":"Aktualisieren","common.clearChats":"Chats löschen"
    },
    es: {
      "nav.new":"Nuevo chat","nav.models":"Modelos","nav.providers":"Proveedores","nav.plugins":"Plugins","nav.agent":"Agente","nav.connectTools":"Conectar herramientas","nav.activity":"Actividad","nav.projects":"Proyectos","nav.library":"Biblioteca","nav.chats":"Chats",
      "menu.settings":"Ajustes","menu.overview":"Resumen","menu.routerStatus":"Estado del router","menu.language":"Idioma","menu.themeDark":"Tema oscuro","menu.themeLight":"Tema claro","menu.source":"Código fuente en GitHub","widget.activate":"Haz clic una vez para activar las notificaciones",
      "page.settings":"Ajustes","page.overview":"Resumen","page.routerStatus":"Estado del router","page.models":"Modelos","page.providers":"Proveedores","page.plugins":"Plugins","page.agent":"Agente","page.activity":"Actividad","page.projects":"Proyectos","page.library":"Biblioteca",
      "common.newChat":"Nuevo chat","common.search":"Buscar","common.refresh":"Actualizar","common.clearChats":"Borrar chats"
    },
    "pt-BR": {
      "nav.new":"Novo chat","nav.models":"Modelos","nav.providers":"Provedores","nav.plugins":"Plugins","nav.agent":"Agente","nav.connectTools":"Conectar ferramentas","nav.activity":"Atividade","nav.projects":"Projetos","nav.library":"Biblioteca","nav.chats":"Conversas",
      "menu.settings":"Configurações","menu.overview":"Visão geral","menu.routerStatus":"Status do roteador","menu.language":"Idioma","menu.themeDark":"Tema escuro","menu.themeLight":"Tema claro","menu.source":"Código-fonte no GitHub","widget.activate":"Clique uma vez para ativar as notificações",
      "page.settings":"Configurações","page.overview":"Visão geral","page.routerStatus":"Status do roteador","page.models":"Modelos","page.providers":"Provedores","page.plugins":"Plugins","page.agent":"Agente","page.activity":"Atividade","page.projects":"Projetos","page.library":"Biblioteca",
      "common.newChat":"Novo chat","common.search":"Pesquisar","common.refresh":"Atualizar","common.clearChats":"Limpar conversas"
    },
    it: {
      "nav.new":"Nuova chat","nav.models":"Modelli","nav.providers":"Provider","nav.plugins":"Plugin","nav.agent":"Agente","nav.connectTools":"Collega strumenti","nav.activity":"Attività","nav.projects":"Progetti","nav.library":"Libreria","nav.chats":"Chat",
      "menu.settings":"Impostazioni","menu.overview":"Panoramica","menu.routerStatus":"Stato del router","menu.language":"Lingua","menu.themeDark":"Tema scuro","menu.themeLight":"Tema chiaro","menu.source":"Codice sorgente su GitHub","widget.activate":"Fai clic una volta per attivare le notifiche",
      "page.settings":"Impostazioni","page.overview":"Panoramica","page.routerStatus":"Stato del router","page.models":"Modelli","page.providers":"Provider","page.plugins":"Plugin","page.agent":"Agente","page.activity":"Attività","page.projects":"Progetti","page.library":"Libreria",
      "common.newChat":"Nuova chat","common.search":"Cerca","common.refresh":"Aggiorna","common.clearChats":"Cancella chat"
    },
    nl: {
      "nav.new":"Nieuwe chat","nav.models":"Modellen","nav.providers":"Providers","nav.plugins":"Plugins","nav.agent":"Agent","nav.connectTools":"Tools koppelen","nav.activity":"Activiteit","nav.projects":"Projecten","nav.library":"Bibliotheek","nav.chats":"Chats",
      "menu.settings":"Instellingen","menu.overview":"Overzicht","menu.routerStatus":"Routerstatus","menu.language":"Taal","menu.themeDark":"Donker thema","menu.themeLight":"Licht thema","menu.source":"Broncode op GitHub","widget.activate":"Klik één keer om meldingen te activeren",
      "page.settings":"Instellingen","page.overview":"Overzicht","page.routerStatus":"Routerstatus","page.models":"Modellen","page.providers":"Providers","page.plugins":"Plugins","page.agent":"Agent","page.activity":"Activiteit","page.projects":"Projecten","page.library":"Bibliotheek",
      "common.newChat":"Nieuwe chat","common.search":"Zoeken","common.refresh":"Vernieuwen","common.clearChats":"Chats wissen"
    },
    pl: {
      "nav.new":"Nowy czat","nav.models":"Modele","nav.providers":"Dostawcy","nav.plugins":"Wtyczki","nav.agent":"Agent","nav.connectTools":"Połącz narzędzia","nav.activity":"Aktywność","nav.projects":"Projekty","nav.library":"Biblioteka","nav.chats":"Czaty",
      "menu.settings":"Ustawienia","menu.overview":"Przegląd","menu.routerStatus":"Stan routera","menu.language":"Język","menu.themeDark":"Ciemny motyw","menu.themeLight":"Jasny motyw","menu.source":"Kod źródłowy na GitHub","widget.activate":"Kliknij raz, aby aktywować powiadomienia",
      "page.settings":"Ustawienia","page.overview":"Przegląd","page.routerStatus":"Stan routera","page.models":"Modele","page.providers":"Dostawcy","page.plugins":"Wtyczki","page.agent":"Agent","page.activity":"Aktywność","page.projects":"Projekty","page.library":"Biblioteka",
      "common.newChat":"Nowy czat","common.search":"Szukaj","common.refresh":"Odśwież","common.clearChats":"Wyczyść czaty"
    },
    uk: {
      "nav.new":"Новий чат","nav.models":"Моделі","nav.providers":"Провайдери","nav.plugins":"Плагіни","nav.agent":"Агент","nav.connectTools":"Підключити інструменти","nav.activity":"Активність","nav.projects":"Проєкти","nav.library":"Бібліотека","nav.chats":"Чати",
      "menu.settings":"Налаштування","menu.overview":"Огляд","menu.routerStatus":"Стан роутера","menu.language":"Мова","menu.themeDark":"Темна тема","menu.themeLight":"Світла тема","menu.source":"Вихідний код на GitHub","widget.activate":"Натисніть один раз, щоб активувати сповіщення",
      "page.settings":"Налаштування","page.overview":"Огляд","page.routerStatus":"Стан роутера","page.models":"Моделі","page.providers":"Провайдери","page.plugins":"Плагіни","page.agent":"Агент","page.activity":"Активність","page.projects":"Проєкти","page.library":"Бібліотека",
      "common.newChat":"Новий чат","common.search":"Пошук","common.refresh":"Оновити","common.clearChats":"Очистити чати"
    },
    tr: {
      "nav.new":"Yeni sohbet","nav.models":"Modeller","nav.providers":"Sağlayıcılar","nav.plugins":"Eklentiler","nav.agent":"Ajan","nav.connectTools":"Araçları bağla","nav.activity":"Etkinlik","nav.projects":"Projeler","nav.library":"Kitaplık","nav.chats":"Sohbetler",
      "menu.settings":"Ayarlar","menu.overview":"Genel bakış","menu.routerStatus":"Yönlendirici durumu","menu.language":"Dil","menu.themeDark":"Koyu tema","menu.themeLight":"Açık tema","menu.source":"GitHub kaynak kodu","widget.activate":"Bildirimleri etkinleştirmek için bir kez tıklayın",
      "page.settings":"Ayarlar","page.overview":"Genel bakış","page.routerStatus":"Yönlendirici durumu","page.models":"Modeller","page.providers":"Sağlayıcılar","page.plugins":"Eklentiler","page.agent":"Ajan","page.activity":"Etkinlik","page.projects":"Projeler","page.library":"Kitaplık",
      "common.newChat":"Yeni sohbet","common.search":"Ara","common.refresh":"Yenile","common.clearChats":"Sohbetleri temizle"
    },
    ja: {
      "nav.new":"新しいチャット","nav.models":"モデル","nav.providers":"プロバイダー","nav.plugins":"プラグイン","nav.agent":"エージェント","nav.connectTools":"ツールを接続","nav.activity":"アクティビティ","nav.projects":"プロジェクト","nav.library":"ライブラリ","nav.chats":"チャット",
      "menu.settings":"設定","menu.overview":"概要","menu.routerStatus":"ルーターの状態","menu.language":"言語","menu.themeDark":"ダークテーマ","menu.themeLight":"ライトテーマ","menu.source":"GitHub のソースコード","widget.activate":"クリックして通知を有効にする",
      "page.settings":"設定","page.overview":"概要","page.routerStatus":"ルーターの状態","page.models":"モデル","page.providers":"プロバイダー","page.plugins":"プラグイン","page.agent":"エージェント","page.activity":"アクティビティ","page.projects":"プロジェクト","page.library":"ライブラリ",
      "common.newChat":"新しいチャット","common.search":"検索","common.refresh":"更新","common.clearChats":"チャットを削除"
    },
    "zh-CN": {
      "nav.new":"新建聊天","nav.models":"模型","nav.providers":"服务提供商","nav.plugins":"插件","nav.agent":"智能代理","nav.connectTools":"连接工具","nav.activity":"活动","nav.projects":"项目","nav.library":"资料库","nav.chats":"聊天",
      "menu.settings":"设置","menu.overview":"概览","menu.routerStatus":"路由器状态","menu.language":"语言","menu.themeDark":"深色主题","menu.themeLight":"浅色主题","menu.source":"GitHub 源代码","widget.activate":"点击一次以启用通知",
      "page.settings":"设置","page.overview":"概览","page.routerStatus":"路由器状态","page.models":"模型","page.providers":"服务提供商","page.plugins":"插件","page.agent":"智能代理","page.activity":"活动","page.projects":"项目","page.library":"资料库",
      "common.newChat":"新建聊天","common.search":"搜索","common.refresh":"刷新","common.clearChats":"清除聊天"
    },
    ko: {
      "nav.new":"새 채팅","nav.models":"모델","nav.providers":"제공업체","nav.plugins":"플러그인","nav.agent":"에이전트","nav.connectTools":"도구 연결","nav.activity":"활동","nav.projects":"프로젝트","nav.library":"라이브러리","nav.chats":"채팅",
      "menu.settings":"설정","menu.overview":"개요","menu.routerStatus":"라우터 상태","menu.language":"언어","menu.themeDark":"어두운 테마","menu.themeLight":"밝은 테마","menu.source":"GitHub 소스 코드","widget.activate":"알림을 활성화하려면 한 번 클릭하세요",
      "page.settings":"설정","page.overview":"개요","page.routerStatus":"라우터 상태","page.models":"모델","page.providers":"제공업체","page.plugins":"플러그인","page.agent":"에이전트","page.activity":"활동","page.projects":"프로젝트","page.library":"라이브러리",
      "common.newChat":"새 채팅","common.search":"검색","common.refresh":"새로고침","common.clearChats":"채팅 지우기"
    },
    ar: {
      "nav.new":"محادثة جديدة","nav.models":"النماذج","nav.providers":"المزوّدون","nav.plugins":"الإضافات","nav.agent":"الوكيل","nav.connectTools":"ربط الأدوات","nav.activity":"النشاط","nav.projects":"المشاريع","nav.library":"المكتبة","nav.chats":"المحادثات",
      "menu.settings":"الإعدادات","menu.overview":"نظرة عامة","menu.routerStatus":"حالة الموجّه","menu.language":"اللغة","menu.themeDark":"المظهر الداكن","menu.themeLight":"المظهر الفاتح","menu.source":"المصدر على GitHub","widget.activate":"انقر مرة واحدة لتفعيل الإشعارات",
      "page.settings":"الإعدادات","page.overview":"نظرة عامة","page.routerStatus":"حالة الموجّه","page.models":"النماذج","page.providers":"المزوّدون","page.plugins":"الإضافات","page.agent":"الوكيل","page.activity":"النشاط","page.projects":"المشاريع","page.library":"المكتبة",
      "common.newChat":"محادثة جديدة","common.search":"بحث","common.refresh":"تحديث","common.clearChats":"مسح المحادثات"
    },
    hi: {
      "nav.new":"नई चैट","nav.models":"मॉडल","nav.providers":"प्रदाता","nav.plugins":"प्लगइन्स","nav.agent":"एजेंट","nav.connectTools":"टूल कनेक्ट करें","nav.activity":"गतिविधि","nav.projects":"प्रोजेक्ट","nav.library":"लाइब्रेरी","nav.chats":"चैट",
      "menu.settings":"सेटिंग्स","menu.overview":"अवलोकन","menu.routerStatus":"राउटर स्थिति","menu.language":"भाषा","menu.themeDark":"डार्क थीम","menu.themeLight":"लाइट थीम","menu.source":"GitHub पर स्रोत कोड","widget.activate":"सूचनाएँ सक्रिय करने के लिए एक बार क्लिक करें",
      "page.settings":"सेटिंग्स","page.overview":"अवलोकन","page.routerStatus":"राउटर स्थिति","page.models":"मॉडल","page.providers":"प्रदाता","page.plugins":"प्लगइन्स","page.agent":"एजेंट","page.activity":"गतिविधि","page.projects":"प्रोजेक्ट","page.library":"लाइब्रेरी",
      "common.newChat":"नई चैट","common.search":"खोजें","common.refresh":"रीफ़्रेश","common.clearChats":"चैट साफ़ करें"
    },
    sv: {
      "nav.new":"Ny chatt","nav.models":"Modeller","nav.providers":"Leverantörer","nav.plugins":"Tillägg","nav.agent":"Agent","nav.connectTools":"Anslut verktyg","nav.activity":"Aktivitet","nav.projects":"Projekt","nav.library":"Bibliotek","nav.chats":"Chattar",
      "menu.settings":"Inställningar","menu.overview":"Översikt","menu.routerStatus":"Routerstatus","menu.language":"Språk","menu.themeDark":"Mörkt tema","menu.themeLight":"Ljust tema","menu.source":"Källkod på GitHub","widget.activate":"Klicka en gång för att aktivera aviseringar",
      "page.settings":"Inställningar","page.overview":"Översikt","page.routerStatus":"Routerstatus","page.models":"Modeller","page.providers":"Leverantörer","page.plugins":"Tillägg","page.agent":"Agent","page.activity":"Aktivitet","page.projects":"Projekt","page.library":"Bibliotek",
      "common.newChat":"Ny chatt","common.search":"Sök","common.refresh":"Uppdatera","common.clearChats":"Rensa chattar"
    },
    cs: {
      "nav.new":"Nový chat","nav.models":"Modely","nav.providers":"Poskytovatelé","nav.plugins":"Doplňky","nav.agent":"Agent","nav.connectTools":"Připojit nástroje","nav.activity":"Aktivita","nav.projects":"Projekty","nav.library":"Knihovna","nav.chats":"Chaty",
      "menu.settings":"Nastavení","menu.overview":"Přehled","menu.routerStatus":"Stav routeru","menu.language":"Jazyk","menu.themeDark":"Tmavý motiv","menu.themeLight":"Světlý motiv","menu.source":"Zdrojový kód na GitHubu","widget.activate":"Jedním kliknutím aktivujete oznámení",
      "page.settings":"Nastavení","page.overview":"Přehled","page.routerStatus":"Stav routeru","page.models":"Modely","page.providers":"Poskytovatelé","page.plugins":"Doplňky","page.agent":"Agent","page.activity":"Aktivita","page.projects":"Projekty","page.library":"Knihovna",
      "common.newChat":"Nový chat","common.search":"Hledat","common.refresh":"Obnovit","common.clearChats":"Vymazat chaty"
    },
    ro: {
      "nav.new":"Chat nou","nav.models":"Modele","nav.providers":"Furnizori","nav.plugins":"Pluginuri","nav.agent":"Agent","nav.connectTools":"Conectează instrumente","nav.activity":"Activitate","nav.projects":"Proiecte","nav.library":"Bibliotecă","nav.chats":"Chat-uri",
      "menu.settings":"Setări","menu.overview":"Prezentare generală","menu.routerStatus":"Stare router","menu.language":"Limbă","menu.themeDark":"Temă întunecată","menu.themeLight":"Temă luminoasă","menu.source":"Cod sursă pe GitHub","widget.activate":"Apasă o dată pentru a activa notificările",
      "page.settings":"Setări","page.overview":"Prezentare generală","page.routerStatus":"Stare router","page.models":"Modele","page.providers":"Furnizori","page.plugins":"Pluginuri","page.agent":"Agent","page.activity":"Activitate","page.projects":"Proiecte","page.library":"Bibliotecă",
      "common.newChat":"Chat nou","common.search":"Caută","common.refresh":"Reîmprospătează","common.clearChats":"Șterge chat-urile"
    },
    vi: {
      "nav.new":"Cuộc trò chuyện mới","nav.models":"Mô hình","nav.providers":"Nhà cung cấp","nav.plugins":"Tiện ích","nav.agent":"Trợ lý","nav.connectTools":"Kết nối công cụ","nav.activity":"Hoạt động","nav.projects":"Dự án","nav.library":"Thư viện","nav.chats":"Trò chuyện",
      "menu.settings":"Cài đặt","menu.overview":"Tổng quan","menu.routerStatus":"Trạng thái bộ định tuyến","menu.language":"Ngôn ngữ","menu.themeDark":"Giao diện tối","menu.themeLight":"Giao diện sáng","menu.source":"Mã nguồn trên GitHub","widget.activate":"Nhấp một lần để bật thông báo",
      "page.settings":"Cài đặt","page.overview":"Tổng quan","page.routerStatus":"Trạng thái bộ định tuyến","page.models":"Mô hình","page.providers":"Nhà cung cấp","page.plugins":"Tiện ích","page.agent":"Trợ lý","page.activity":"Hoạt động","page.projects":"Dự án","page.library":"Thư viện",
      "common.newChat":"Cuộc trò chuyện mới","common.search":"Tìm kiếm","common.refresh":"Làm mới","common.clearChats":"Xóa trò chuyện"
    }
  };
  let locale = "en";
  const byCode = new Map(languages.map(([code, name]) => [code, name]));
  const normalize = (code) => {
    const value = String(code || "").toLowerCase();
    if (value.startsWith("pt")) return "pt-BR";
    if (value.startsWith("zh")) return "zh-CN";
    const exact = languages.find(([key]) => key.toLowerCase() === value);
    if (exact) return exact[0];
    const short = value.split("-")[0];
    return languages.some(([key]) => key === short) ? short : "en";
  };
  const t = (key) => (translations[locale] && translations[locale][key]) || en[key] || key;
  function apply(root = document) {
    root.querySelectorAll?.("[data-i18n]").forEach((node) => {
      const isDark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      const value = node.id === "themeLabel" ? t(isDark ? "menu.themeLight" : "menu.themeDark") : t(node.dataset.i18n);
      if (node.dataset.i18nAttr) node.setAttribute(node.dataset.i18nAttr, value);
      else node.textContent = value;
    });
    root.querySelectorAll?.("[data-i18n-placeholder]").forEach((node) => {
      node.placeholder = t(node.dataset.i18nPlaceholder);
    });
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    const current = document.getElementById("languageCurrent");
    if (current) current.textContent = byCode.get(locale) || "English";
    document.querySelectorAll("[data-language]").forEach((button) => {
      const active = button.dataset.language === locale;
      button.classList.toggle("on", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  function setLanguage(code) {
    if (!byCode.has(code)) return;
    locale = code;
    try { localStorage.setItem(STORAGE, code); } catch {}
    apply();
    document.getElementById("languageMenu")?.setAttribute("hidden", "");
    document.getElementById("languageButton")?.setAttribute("aria-expanded", "false");
    window.dispatchEvent(new CustomEvent("aimonster:language-change", { detail: { language: code } }));
  }
  function init() {
    try { locale = normalize(localStorage.getItem(STORAGE) || navigator.language); }
    catch { locale = normalize(navigator.language); }
    apply();
    window.addEventListener("free-monster:navigate", () => apply());
    const toggle = document.getElementById("languageButton");
    const menu = document.getElementById("languageMenu");
    toggle?.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!menu) return;
      const open = menu.hidden;
      menu.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });
    menu?.addEventListener("click", (event) => {
      const choice = event.target.closest("[data-language]");
      if (choice) setLanguage(choice.dataset.language);
    });
    document.addEventListener("click", (event) => {
      if (event.target.closest("#languageButton,#languageMenu")) return;
      if (menu) menu.hidden = true;
      toggle?.setAttribute("aria-expanded", "false");
    });
  }
  window.MonsterI18n = { t, apply, setLanguage, get language() { return locale; }, languages };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();