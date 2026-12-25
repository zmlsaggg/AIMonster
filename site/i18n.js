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
    "nav.agent":"Agent", "nav.swarm":"Swarm", "nav.connectTools":"Connect tools", "nav.activity":"Activity",
    "nav.projects":"Projects", "nav.library":"Library", "nav.chats":"Chats",
    "menu.settings":"Settings", "menu.overview":"Overview", "menu.routerStatus":"Router status",
    "menu.language":"Language", "menu.themeDark":"Dark theme", "menu.themeLight":"Light theme",
    "menu.source":"Source code on GitHub", "widget.activate":"Click once to activate notifications",
    "page.settings":"Settings", "page.overview":"Overview", "page.routerStatus":"Router status",
    "page.models":"Models", "page.providers":"Providers", "page.plugins":"Plugins",
    "page.agent":"Agent", "page.swarm":"Swarm", "page.activity":"Activity", "page.projects":"Projects", "page.library":"Library",
    "swarm.intro":"A coordinated team of specialist models. Parallel implementation, conflict resolution and independent review.", "swarm.workspace":"Workspace", "swarm.taskTitle":"What should the team accomplish?", "swarm.use":"Use in Swarm",
    "common.newChat":"New chat", "common.search":"Search", "common.refresh":"Refresh", "common.clearChats":"Clear chats"
  };
  const translations = {
    en,
    ru: {
      "nav.new":"Новый чат","nav.models":"Модели","nav.providers":"Провайдеры","nav.plugins":"Плагины","nav.agent":"Агент","nav.swarm":"Рой","nav.connectTools":"Подключить инструменты","nav.activity":"Активность","nav.projects":"Проекты","nav.library":"Библиотека","nav.chats":"Чаты",
      "menu.settings":"Настройки","menu.overview":"Обзор","menu.routerStatus":"Статус роутера","menu.language":"Язык","menu.themeDark":"Тёмная тема","menu.themeLight":"Светлая тема","menu.source":"Исходный код на GitHub","widget.activate":"Нажмите один раз, чтобы активировать уведомления",
      "page.settings":"Настройки","page.overview":"Обзор","page.routerStatus":"Статус роутера","page.models":"Модели","page.providers":"Провайдеры","page.plugins":"Плагины","page.agent":"Агент","page.swarm":"Рой","page.activity":"Активность","page.projects":"Проекты","page.library":"Библиотека",
      "swarm.intro":"Команда специализированных моделей: параллельная реализация, объединение правок и независимая проверка.", "swarm.workspace":"Рабочая папка", "swarm.taskTitle":"Какую задачу должна выполнить команда?", "swarm.use":"Использовать в Рое",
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
  const extraTranslations = {
    en: {
      "nav.recent":"Recent","page.chats":"Chats",
      "chats.intro":"Every chat on this device, with the archive and the ones you pinned.",
      "chats.sortBy":"Sort chats","chats.newest":"Newest first","chats.oldest":"Oldest first","chats.largest":"Largest first","chats.smallest":"Smallest first","chats.az":"Name A to Z","chats.za":"Name Z to A",
      "chats.selectMode":"Select chats","chats.openAll":"All chats and archive","chats.all":"All","chats.pinned":"Pinned","chats.archived":"Archive",
      "chats.archive":"Archive","chats.restore":"Restore from the archive","chats.pin":"Pin to the top","chats.unpin":"Unpin from the top","chats.rename":"Rename","chats.branch":"Branch into a new chat","chats.select":"Select chats","chats.actions":"Chat actions",
      "chats.showAll":"Show all chats ({n})","chats.showFewer":"Show fewer","common.delete":"Delete",
      "plugins.popular":"Popular","plugins.popularHeading":"Most popular","plugins.tabAll":"All plugins","plugins.tabAdded":"Added","plugins.tabAccounts":"Connected accounts",
      "plugins.add":"Add","plugins.added":"Added","plugins.addToMine":"Add to my plugins","plugins.remove":"Remove from my plugins","plugins.connect":"Connect","plugins.openPage":"Open page ↗","plugins.builtinChip":"Built in",
      "plugins.noneAdded":"No plugins added yet. Add one from Popular or All plugins: it then appears here and in the chat menu.",
      "plugins.noneFound":"No plugins match this search.","plugins.showAll":"Show all {n} plugins","plugins.allTags":"All",
      "plugins.developer":"Developer","plugins.type":"Type","plugins.account":"Needs","plugins.accountBuiltin":"Nothing extra: sign in here in AI Monster",
      "plugins.accountOwn":"An account on the service, connected on its own page","plugins.tags":"Tags",
      "plugins.shortcutNote":"This page is a shortcut: connect the account there, and keep the plugin one click away here.",
      "plugins.builtinNote":"Accounts are signed in and stored by the AI Monster Router on your computer, never by this website.",
      "plugins.offlineTitle":"Connect the local server first","plugins.connectLocal":"Connect the local server","plugins.howToInstall":"How to install it",
      "plugins.mine":"My plugins","plugins.browse":"Browse plugins",
      "providers.search":"Search providers","providers.keyRejected":"Key rejected","providers.checkingKey":"Checking the key…","providers.waitingSignIn":"Waiting for the sign-in…","providers.remove":"Remove","providers.signInWith":"Sign in with {name}","providers.orPasteKey":"or paste a key:","providers.pasteAnotherKey":"Paste another key","providers.optionalKey":"Optional: your own key","providers.pasteProviderKey":"Paste your {name} key","providers.addAndOn":"Add and turn on","providers.addKey":"Add key","providers.website":"Website","providers.getKey":"Get a key","providers.test":"Test","providers.testing":"Testing…","providers.showAll":"Show all {total}",
      "plugins.shortDescription":"Extend chats and Agent with real service integrations.",
      "agent.welcomeChat":"How can I help you today?","agent.swarm":"Experimental Swarm","agent.swarmDescription":"Two read-only reviewers work in parallel, then one builder stages edits. Requires three provider routes.",
      "library.personalDescription":"Your personal collection of prompts and reusable instructions. Stored in this browser.","library.savePromptDesc":"Keep useful instructions close at hand.","library.saveToLibrary":"Save to Library","library.delete":"Delete","library.searchSaved":"Search saved prompts…","library.alreadySaved":"This prompt is already in your Library.","library.saved":"Added to your Library.","library.loadFailed":"Could not load the prompt collection: ","library.catalogUnavailable":"Prompt collection unavailable",
      "common.noPromptMatches":"No matching prompts. Try another search or category.",
      "overview.intro":"Your AI workspace. One interface for models, providers and smart routing.","overview.browserWorkspace":"Browser workspace","overview.heroTitle":"All your AI models. One place to work.","overview.heroDescription":"Connect your own free provider keys or an existing AI Monster. Chat, explore models and route requests without installing a desktop app.","overview.apiEndpoint":"API endpoint","overview.selectedModel":"Selected model","overview.connectionStatus":"Connection status","overview.modelsDiscovered":"models discovered","overview.connectedEndpoint":"connected endpoint","overview.requestsSession":"requests this session","overview.successfulResponses":"successful responses","overview.howWorks":"How AI Monster works","overview.howWorksDesc":"Use your provider directly or put the Router in front of it.","overview.getStarted":"Get started","overview.getStartedDesc":"Three steps to your first answer.","overview.workflow":"Built for your workflow","overview.workflowDesc":"Chat with models, browse what is free, or let the agent edit a project.",
      "router.liveStatusDesc":"Live status from the AI Monster endpoint connected in Settings.","router.checkStatus":"Check status","router.connectionInfo":"Connection information","router.endpoint":"Endpoint","router.selectedModel":"Selected model","router.authentication":"Authentication",
      "settings.localServer":"Local server","settings.privacy":"Privacy and data","settings.connectLocal":"Connect the local server","settings.installGuide":"Installation guide","settings.chats":"Chats","settings.syncRouter":"Sync with local Router","settings.syncChatHistory":"Sync chat history","settings.providersKeys":"Providers and keys","settings.clearChats":"Clear chats","settings.chatsDesc":"Saved on this device and kept after closing the tab.","settings.syncRouterDesc":"Optional: keep this browser's chat history in sync with the AI Monster Router running on this computer.","settings.syncChatDesc":"Chat text is copied only to your own local Router. It is not uploaded to AI Monster or GitHub Pages.","settings.providersKeysDesc":"Turns every provider off and deletes the keys kept in this browser. Keys in the local server stay."
    },
    ru: {
      "nav.recent":"Недавние","page.chats":"Чаты",
      "chats.intro":"Все чаты на этом устройстве, архив и закреплённые.",
      "chats.sortBy":"Сортировка чатов","chats.newest":"Сначала новые","chats.oldest":"Сначала старые","chats.largest":"Сначала большие","chats.smallest":"Сначала маленькие","chats.az":"Название А–Я","chats.za":"Название Я–А",
      "chats.selectMode":"Выбрать чаты","chats.openAll":"Все чаты и архив","chats.all":"Все","chats.pinned":"Закреплённые","chats.archived":"Архив",
      "chats.archive":"В архив","chats.restore":"Вернуть из архива","chats.pin":"Закрепить","chats.unpin":"Открепить","chats.rename":"Переименовать","chats.branch":"Ответвить в новый чат","chats.select":"Выбрать чаты","chats.actions":"Действия с чатом",
      "chats.showAll":"Показать все чаты ({n})","chats.showFewer":"Свернуть","common.delete":"Удалить",
      "plugins.popular":"Популярные","plugins.popularHeading":"Сначала самые популярные","plugins.tabAll":"Все плагины","plugins.tabAdded":"Добавленные","plugins.tabAccounts":"Подключённые аккаунты",
      "plugins.add":"Добавить","plugins.added":"Добавлен","plugins.addToMine":"Добавить в мои плагины","plugins.remove":"Убрать из моих плагинов","plugins.connect":"Подключить","plugins.openPage":"Открыть страницу ↗","plugins.builtinChip":"Встроен",
      "plugins.noneAdded":"Пока нет добавленных плагинов. Добавьте любой из «Популярных» или «Всех плагинов» — он появится здесь и в меню чата.",
      "plugins.noneFound":"Плагины не найдены.","plugins.showAll":"Показать все плагины ({n})","plugins.allTags":"Все",
      "plugins.developer":"Разработчик","plugins.type":"Тип","plugins.account":"Что нужно","plugins.accountBuiltin":"Ничего: вход здесь, в AI Monster",
      "plugins.accountOwn":"Ваш аккаунт в сервисе, вход на его собственной странице","plugins.tags":"Метки",
      "plugins.shortcutNote":"Это ярлык: подключите аккаунт на странице плагина, а он останется под рукой здесь.",
      "plugins.builtinNote":"Аккаунты подписываются и хранятся в AI Monster Router на вашем компьютере, а не на сайте.",
      "plugins.offlineTitle":"Сначала подключите локальный сервер","plugins.connectLocal":"Подключить локальный сервер","plugins.howToInstall":"Как установить",
      "plugins.mine":"Мои плагины","plugins.browse":"Все плагины",
      "providers.search":"Поиск провайдеров","providers.keyRejected":"Ключ отклонён","providers.checkingKey":"Проверяем ключ…","providers.waitingSignIn":"Ожидание входа…","providers.remove":"Удалить","providers.signInWith":"Войти через {name}","providers.orPasteKey":"или вставьте ключ:","providers.pasteAnotherKey":"Вставить ещё один ключ","providers.optionalKey":"Необязательно: свой ключ","providers.pasteProviderKey":"Вставьте ключ {name}","providers.addAndOn":"Добавить и включить","providers.addKey":"Добавить ключ","providers.website":"Сайт","providers.getKey":"Получить ключ","providers.test":"Проверить","providers.testing":"Проверка…","providers.showAll":"Показать все ({total})",
      "plugins.shortDescription":"Подключайте сервисы и давайте чату и Агенту доступ к их инструментам.",
      "agent.welcomeChat":"Чем могу помочь?","agent.swarm":"Экспериментальный рой","agent.swarmDescription":"Два независимых агента проверяют проект параллельно, затем один исполнитель вносит изменения. Нужно не менее трёх маршрутов провайдеров.",
      "library.personalDescription":"Ваша личная коллекция промптов и инструкций. Хранится в этом браузере.","library.savePromptDesc":"Сохраните полезные инструкции под рукой.","library.saveToLibrary":"Сохранить в библиотеку","library.delete":"Удалить","library.searchSaved":"Поиск сохранённых промптов…","library.alreadySaved":"Этот промпт уже есть в библиотеке.","library.saved":"Добавлено в библиотеку.","library.loadFailed":"Не удалось загрузить коллекцию промптов: ","library.catalogUnavailable":"Коллекция промптов недоступна",
      "common.noPromptMatches":"Подходящие промпты не найдены. Попробуйте изменить поиск или категорию.",
      "overview.intro":"Ваше рабочее пространство ИИ. Модели, провайдеры и умная маршрутизация в одном интерфейсе.","overview.browserWorkspace":"Рабочее пространство в браузере","overview.heroTitle":"Все ваши ИИ-модели. В одном месте.","overview.heroDescription":"Подключайте свои бесплатные API-ключи или существующий AI Monster. Общайтесь с моделями, изучайте каталог и маршрутизируйте запросы без установки приложения.","overview.apiEndpoint":"Адрес API","overview.selectedModel":"Выбранная модель","overview.connectionStatus":"Статус подключения","overview.modelsDiscovered":"найдено моделей","overview.connectedEndpoint":"подключённый адрес","overview.requestsSession":"запросов за сессию","overview.successfulResponses":"успешных ответов","overview.howWorks":"Как работает AI Monster","overview.howWorksDesc":"Используйте провайдера напрямую или подключите перед ним Router.","overview.getStarted":"Начало работы","overview.getStartedDesc":"Три шага до первого ответа.","overview.workflow":"Для вашего рабочего процесса","overview.workflowDesc":"Общайтесь с моделями, изучайте бесплатные варианты или поручите агенту редактировать проект.",
      "router.liveStatusDesc":"Статус подключённого в настройках экземпляра AI Monster Router в реальном времени.","router.checkStatus":"Проверить статус","router.connectionInfo":"Информация о подключении","router.endpoint":"Адрес","router.selectedModel":"Выбранная модель","router.authentication":"Авторизация",
      "settings.localServer":"Локальный сервер","settings.privacy":"Конфиденциальность и данные","settings.connectLocal":"Подключить локальный сервер","settings.installGuide":"Инструкция по установке","settings.chats":"Чаты","settings.syncRouter":"Синхронизация с локальным Router","settings.syncChatHistory":"Синхронизировать историю чатов","settings.providersKeys":"Провайдеры и ключи","settings.clearChats":"Очистить чаты","settings.chatsDesc":"Сохраняются на этом устройстве и остаются после закрытия вкладки.","settings.syncRouterDesc":"Необязательно: синхронизируйте историю чатов браузера с AI Monster Router на этом компьютере.","settings.syncChatDesc":"Текст чатов копируется только в ваш локальный Router. Он не загружается в AI Monster или на GitHub Pages.","settings.providersKeysDesc":"Выключает все провайдеры и удаляет сохранённые в браузере ключи. Ключи локального сервера останутся."
    }
  };
  Object.assign(en, extraTranslations.en);
  Object.entries(extraTranslations).forEach(([code, dictionary]) => {
    if (code !== "en") translations[code] = { ...(translations[code] || {}), ...dictionary };
  });
  const extraCoreEn = {
    "settings.localIntro":"AI Monster must be running on this computer. Press Connect, then Allow in the window that opens. No key to copy. This browser remembers the connection, and provider keys stay the same in both places.",
    "settings.deleteKeys":"Delete keys","router.connectionInfoDesc":"The browser only displays information returned by the Router you connect. No shared public Router credentials are embedded in this website.","router.siteHost":"AI Monster website · GitHub Pages","router.siteAvailability":"Checking public site availability","router.status":"Router status","router.notChecked":"Not checked","router.connectToSeeStats":"Connect to a running Router to display live statistics.",
    "overview.connectProvider":"Connect a provider","overview.newChat":"New chat","overview.addFreeKey":"Add a free key","overview.startChat":"Start a chat","overview.connectLocal":"Connect local app","overview.providerStep":"Turn on providers","overview.providerStepDesc":"Several at once; some need no key.","overview.testStep":"Test the connection","overview.testStepDesc":"Discover models available to your key.","overview.chatStep":"Send your first message","overview.chatStepDesc":"Try a model in the browser.",
    "common.messagePlaceholder":"How can I help you today?","agent.taskPlaceholder":"Describe a task for your project"
  };
  const extraCoreRu = {
    "settings.localIntro":"AI Monster должен быть запущен на этом компьютере. Нажмите «Подключить», затем «Разрешить» в открывшемся окне. Копировать ключ не нужно. Браузер запомнит подключение, а ключи провайдеров будут общими для обоих интерфейсов.",
    "settings.deleteKeys":"Удалить ключи","router.connectionInfoDesc":"Браузер отображает только сведения, которые возвращает подключённый вами Router. На сайте нет общих публичных ключей доступа к роутеру.","router.siteHost":"Сайт AI Monster · GitHub Pages","router.siteAvailability":"Проверяем доступность сайта","router.status":"Статус роутера","router.notChecked":"Не проверен","router.connectToSeeStats":"Подключите работающий Router, чтобы увидеть статистику.",
    "overview.connectProvider":"Подключить провайдера","overview.newChat":"Новый чат","overview.addFreeKey":"Добавить бесплатный ключ","overview.startChat":"Начать чат","overview.connectLocal":"Подключить локальное приложение","overview.providerStep":"Включить провайдеры","overview.providerStepDesc":"Можно сразу несколько; некоторым ключ не нужен.","overview.testStep":"Проверить подключение","overview.testStepDesc":"Найти модели, доступные с вашим ключом.","overview.chatStep":"Отправить первое сообщение","overview.chatStepDesc":"Попробуйте модель прямо в браузере.",
    "common.messagePlaceholder":"Чем могу помочь?","agent.taskPlaceholder":"Опишите задачу для проекта"
  };
  Object.assign(en, extraCoreEn);
  translations.ru = { ...(translations.ru || {}), ...extraCoreRu };
  Object.assign(en, {
    "connect.clineDesc":"Configure an OpenAI-compatible provider in the Cline settings.",
    "connect.zedDesc":"Add AI Monster under OpenAI-compatible language models.",
    "connect.gooseDesc":"Launch Goose with AI Monster as its OpenAI-compatible provider.",
    "connect.jetbrainsDesc":"Add the Router as a third-party OpenAI-compatible model provider."
  });
  translations.ru = { ...(translations.ru || {}), 
    "connect.clineDesc":"Настройте совместимый с OpenAI провайдер в параметрах Cline.",
    "connect.zedDesc":"Добавьте AI Monster в список OpenAI-совместимых языковых моделей.",
    "connect.gooseDesc":"Запустите Goose с AI Monster в качестве OpenAI-совместимого провайдера.",
    "connect.jetbrainsDesc":"Добавьте Router как стороннего провайдера с совместимостью с OpenAI."
  };
  const coreKeys = [
    "providers.whereAnswers","providers.thisBrowser","providers.browserDesc","providers.localServer","providers.localDesc","providers.customApi","providers.customDesc","providers.autoNote","providers.syncKeys","providers.rememberKeys","providers.rememberDesc",
    "providers.filterAll","providers.filterOn","providers.noKey","providers.turnOnAll","providers.turnOffAll","providers.enabledCount","providers.noneOn","providers.noMatches",
    "plugins.description","agent.greeting","agent.openFolder","library.catalogTitle","library.catalogDesc","library.searchCatalog","library.allCategories","library.savedPrompts","library.savePrompt","library.useChat","library.useAgent","library.addToLibrary","common.loadMore"
  ];
  const coreValues = {
    en: ["Where answers come from","This browser","Turn on several providers. Nothing to install.","Local server","The router on your computer picks the provider.","One custom API","Any OpenAI-compatible address.","With auto selected, the next provider answers when one is busy. Keys go straight from this browser to their own provider.","Sync keys with the local server","Remember API keys on this device","Off: keys are forgotten when you close the tab. Leave it off on a shared computer.","All","On","No key needed","Turn on all without a key","Turn off all","{on} of {total} on","Nothing is on yet.","No providers match.","Connect real services to give chats and Agent access to their tools. Account sign-ins stay encrypted in your local AI Monster Router; no plugin credentials are stored on this website.","What should we build?","Open folder","Prompt collection","A local collection of open prompts. Search, copy, or save them to your personal library.","Search the public prompt collection…","All categories","Saved prompts","Save a prompt","Use in chat","Use in Agent","Add to my Library","Load more"],
    ru: ["Откуда приходят ответы","Этот браузер","Включите несколько провайдеров. Ничего устанавливать не нужно.","Локальный сервер","Роутер на вашем компьютере выбирает провайдера.","Свой API","Любой адрес с поддержкой OpenAI API.","При выборе auto следующий провайдер отвечает, если текущий занят. Ключи отправляются напрямую от браузера соответствующим провайдерам.","Синхронизировать ключи с локальным сервером","Сохранять API-ключи на этом устройстве","Если выключено, ключи удаляются после закрытия вкладки. Не включайте на общем компьютере.","Все","Включено","Без ключа","Включить все без ключа","Выключить все","Включено: {on} из {total}","Пока ничего не включено.","Провайдеры не найдены.","Подключайте сервисы, чтобы дать чату и Агенту доступ к их инструментам. Входы в аккаунты зашифрованы в локальном AI Monster Router; на сайте данные плагинов не хранятся.","Что будем создавать?","Открыть папку","Коллекция промптов","Локальная подборка открытых промптов. Ищите, копируйте или сохраняйте их в свою библиотеку.","Поиск по открытым промптам…","Все категории","Сохранённые промпты","Сохранить промпт","В чат","В Агент","В мою библиотеку","Загрузить ещё"],
    fr: ["Source des réponses","Ce navigateur","Activez plusieurs fournisseurs. Rien à installer.","Serveur local","Le routeur de votre ordinateur choisit le fournisseur.","API personnalisée","Toute adresse compatible avec OpenAI.","Avec auto, le fournisseur suivant répond lorsque le précédent est occupé. Les clés sont envoyées directement aux fournisseurs.","Synchroniser les clés avec le serveur local","Mémoriser les clés API sur cet appareil","Désactivé : les clés sont oubliées à la fermeture de l’onglet. À éviter sur un ordinateur partagé.","Tous","Actifs","Sans clé","Tout activer sans clé","Tout désactiver","{on} sur {total} actifs","Aucun fournisseur activé.","Aucun fournisseur correspondant.","Connectez des services pour donner au chat et à l’Agent accès à leurs outils. Les connexions sont chiffrées dans votre routeur local AI Monster ; aucun identifiant de plugin n’est stocké sur ce site.","Que voulons-nous créer ?","Ouvrir un dossier","Collection de prompts","Une collection locale de prompts ouverts. Recherchez, copiez ou enregistrez-les dans votre bibliothèque.","Rechercher dans les prompts…","Toutes les catégories","Prompts enregistrés","Enregistrer un prompt","Utiliser dans le chat","Utiliser dans l’Agent","Ajouter à ma bibliothèque","Afficher plus"],
    de: ["Woher die Antworten kommen","Dieser Browser","Aktiviere mehrere Anbieter. Keine Installation nötig.","Lokaler Server","Der Router auf deinem Computer wählt den Anbieter.","Eigene API","Jede OpenAI-kompatible Adresse.","Bei auto antwortet der nächste Anbieter, wenn einer ausgelastet ist. Schlüssel gehen direkt vom Browser an den Anbieter.","Schlüssel mit lokalem Server synchronisieren","API-Schlüssel auf diesem Gerät speichern","Aus: Schlüssel werden beim Schließen des Tabs vergessen. Nicht auf gemeinsam genutzten Geräten aktivieren.","Alle","Aktiv","Kein Schlüssel nötig","Alle ohne Schlüssel aktivieren","Alle deaktivieren","{on} von {total} aktiv","Noch nichts aktiviert.","Keine Anbieter gefunden.","Verbinde Dienste, damit Chat und Agent deren Tools nutzen können. Anmeldungen bleiben verschlüsselt in deinem lokalen AI Monster Router; Plugin-Zugangsdaten werden nicht auf dieser Website gespeichert.","Was sollen wir bauen?","Ordner öffnen","Prompt-Sammlung","Eine lokale Sammlung offener Prompts. Suche, kopiere oder speichere sie in deiner persönlichen Bibliothek.","Öffentliche Prompts durchsuchen…","Alle Kategorien","Gespeicherte Prompts","Prompt speichern","Im Chat verwenden","Im Agent verwenden","In meine Bibliothek","Mehr laden"],
    es: ["De dónde vienen las respuestas","Este navegador","Activa varios proveedores. No hace falta instalar nada.","Servidor local","El router de tu ordenador elige el proveedor.","API personalizada","Cualquier dirección compatible con OpenAI.","Con auto, el siguiente proveedor responde cuando uno está ocupado. Las claves van directamente desde el navegador al proveedor.","Sincronizar claves con el servidor local","Recordar claves API en este dispositivo","Desactivado: las claves se olvidan al cerrar la pestaña. No lo actives en un equipo compartido.","Todos","Activos","No necesita clave","Activar todos sin clave","Desactivar todos","{on} de {total} activos","Todavía no hay ninguno activo.","No hay proveedores coincidentes.","Conecta servicios para dar al chat y al Agente acceso a sus herramientas. Los inicios de sesión quedan cifrados en tu Router local de AI Monster; este sitio no almacena credenciales de plugins.","¿Qué vamos a crear?","Abrir carpeta","Colección de prompts","Una colección local de prompts abiertos. Busca, copia o guárdalos en tu biblioteca personal.","Buscar en la colección…","Todas las categorías","Prompts guardados","Guardar un prompt","Usar en el chat","Usar en Agent","Añadir a mi biblioteca","Cargar más"],
    "pt-BR": ["De onde vêm as respostas","Este navegador","Ative vários provedores. Nada para instalar.","Servidor local","O roteador do seu computador escolhe o provedor.","API personalizada","Qualquer endereço compatível com OpenAI.","Com auto, o próximo provedor responde quando um está ocupado. As chaves vão direto do navegador ao provedor.","Sincronizar chaves com o servidor local","Lembrar chaves de API neste dispositivo","Desativado: as chaves são esquecidas ao fechar a aba. Evite em computadores compartilhados.","Todos","Ativos","Não precisa de chave","Ativar todos sem chave","Desativar todos","{on} de {total} ativos","Nada ativado ainda.","Nenhum provedor encontrado.","Conecte serviços para dar ao chat e ao Agente acesso às ferramentas deles. Os logins ficam criptografados no AI Monster Router local; este site não armazena credenciais de plugins.","O que vamos criar?","Abrir pasta","Coleção de prompts","Uma coleção local de prompts abertos. Pesquise, copie ou salve na sua biblioteca pessoal.","Pesquisar prompts…","Todas as categorias","Prompts salvos","Salvar prompt","Usar no chat","Usar no Agent","Adicionar à minha biblioteca","Carregar mais"],
    it: ["Da dove arrivano le risposte","Questo browser","Attiva più provider. Non serve installare nulla.","Server locale","Il router sul tuo computer sceglie il provider.","API personalizzata","Qualsiasi indirizzo compatibile con OpenAI.","Con auto, il provider successivo risponde quando uno è occupato. Le chiavi vanno direttamente dal browser al provider.","Sincronizza le chiavi con il server locale","Ricorda le chiavi API su questo dispositivo","Disattivato: le chiavi vengono dimenticate alla chiusura della scheda. Evitalo sui computer condivisi.","Tutti","Attivi","Non serve una chiave","Attiva tutti senza chiave","Disattiva tutti","{on} di {total} attivi","Nessun provider attivo.","Nessun provider trovato.","Collega servizi per dare a chat e Agent accesso ai loro strumenti. Gli accessi restano cifrati nel tuo AI Monster Router locale; questo sito non memorizza credenziali dei plugin.","Cosa vogliamo creare?","Apri cartella","Raccolta di prompt","Una raccolta locale di prompt aperti. Cerca, copia o salva nella tua libreria personale.","Cerca nella raccolta…","Tutte le categorie","Prompt salvati","Salva un prompt","Usa nella chat","Usa in Agent","Aggiungi alla mia libreria","Carica altro"],
    nl: ["Waar antwoorden vandaan komen","Deze browser","Schakel meerdere providers in. Niets installeren.","Lokale server","De router op je computer kiest de provider.","Eigen API","Elk OpenAI-compatibel adres.","Met auto antwoordt de volgende provider als er één bezet is. Sleutels gaan rechtstreeks vanuit deze browser naar de provider.","Sleutels synchroniseren met de lokale server","API-sleutels onthouden op dit apparaat","Uit: sleutels worden vergeten wanneer je het tabblad sluit. Niet gebruiken op een gedeelde computer.","Alle","Aan","Geen sleutel nodig","Alles zonder sleutel inschakelen","Alles uitschakelen","{on} van {total} actief","Er staat nog niets aan.","Geen providers gevonden.","Verbind diensten zodat chat en Agent hun tools kunnen gebruiken. Aanmeldingen blijven versleuteld in je lokale AI Monster Router; deze website bewaart geen plugin-inloggegevens.","Wat gaan we bouwen?","Map openen","Promptcollectie","Een lokale verzameling open prompts. Zoek, kopieer of bewaar ze in je persoonlijke bibliotheek.","Zoek in de collectie…","Alle categorieën","Opgeslagen prompts","Prompt opslaan","In chat gebruiken","In Agent gebruiken","Toevoegen aan mijn bibliotheek","Meer laden"],
    pl: ["Skąd pochodzą odpowiedzi","Ta przeglądarka","Włącz kilku dostawców. Niczego nie trzeba instalować.","Serwer lokalny","Router na twoim komputerze wybiera dostawcę.","Własne API","Dowolny adres zgodny z OpenAI.","Przy ustawieniu auto kolejny dostawca odpowie, gdy poprzedni jest zajęty. Klucze są wysyłane bezpośrednio do dostawców.","Synchronizuj klucze z lokalnym serwerem","Zapamiętaj klucze API na tym urządzeniu","Wyłączone: klucze są zapominane po zamknięciu karty. Nie włączaj na współdzielonym komputerze.","Wszyscy","Włączone","Bez klucza","Włącz wszystkie bez klucza","Wyłącz wszystkie","{on} z {total} włączonych","Nic nie jest jeszcze włączone.","Nie znaleziono dostawców.","Połącz usługi, aby czat i Agent mogły korzystać z ich narzędzi. Logowania są szyfrowane w lokalnym AI Monster Router; ta strona nie przechowuje danych wtyczek.","Co budujemy?","Otwórz folder","Kolekcja promptów","Lokalna kolekcja otwartych promptów. Wyszukuj, kopiuj i zapisuj je w swojej bibliotece.","Szukaj w kolekcji…","Wszystkie kategorie","Zapisane prompty","Zapisz prompt","Użyj w czacie","Użyj w Agent","Dodaj do biblioteki","Wczytaj więcej"],
    uk: ["Звідки надходять відповіді","Цей браузер","Увімкніть кілька провайдерів. Нічого встановлювати не потрібно.","Локальний сервер","Роутер на вашому комп’ютері вибирає провайдера.","Власний API","Будь-яка адреса із сумісністю з OpenAI.","З auto наступний провайдер відповість, коли попередній зайнятий. Ключі надсилаються напряму провайдерам.","Синхронізувати ключі з локальним сервером","Запам’ятати API-ключі на цьому пристрої","Вимкнено: ключі забуваються після закриття вкладки. Не вмикайте на спільному комп’ютері.","Усі","Увімкнено","Без ключа","Увімкнути всі без ключа","Вимкнути всі","Увімкнено {on} із {total}","Ще нічого не ввімкнено.","Провайдерів не знайдено.","Підключайте сервіси, щоб чат і Агент отримали доступ до їхніх інструментів. Входи шифруються у вашому локальному AI Monster Router; сайт не зберігає облікові дані плагінів.","Що будемо створювати?","Відкрити папку","Колекція промптів","Локальна колекція відкритих промптів. Шукайте, копіюйте та зберігайте їх у своїй бібліотеці.","Пошук у колекції…","Усі категорії","Збережені промпти","Зберегти промпт","У чат","В Агент","До моєї бібліотеки","Завантажити ще"],
    tr: ["Yanıtların kaynağı","Bu tarayıcı","Birden fazla sağlayıcıyı etkinleştir. Kurulum gerekmez.","Yerel sunucu","Bilgisayarındaki yönlendirici sağlayıcıyı seçer.","Özel API","OpenAI uyumlu herhangi bir adres.","auto seçildiğinde biri meşgulse sıradaki sağlayıcı yanıt verir. Anahtarlar tarayıcıdan doğrudan sağlayıcıya gider.","Anahtarları yerel sunucuyla eşitle","API anahtarlarını bu cihazda hatırla","Kapalı: sekmeyi kapattığında anahtarlar unutulur. Ortak bilgisayarda açma.","Tümü","Açık","Anahtar gerekmez","Anahtarsız tümünü aç","Tümünü kapat","{total} sağlayıcıdan {on} açık","Henüz açık sağlayıcı yok.","Eşleşen sağlayıcı yok.","Sohbet ve Agent araçlarına erişim vermek için servisleri bağla. Oturum açma bilgileri yerel AI Monster Router içinde şifrelenir; bu web sitesi eklenti kimlik bilgilerini saklamaz.","Ne geliştirelim?","Klasör aç","Prompt koleksiyonu","Açık prompt'lardan oluşan yerel koleksiyon. Ara, kopyala veya kişisel kitaplığına kaydet.","Koleksiyonda ara…","Tüm kategoriler","Kaydedilmiş prompt'lar","Prompt kaydet","Sohbette kullan","Agent'ta kullan","Kitaplığıma ekle","Daha fazla yükle"],
    ja: ["回答の送信元","このブラウザー","複数のプロバイダーを有効にできます。インストールは不要です。","ローカルサーバー","PC上のルーターがプロバイダーを選択します。","カスタム API","OpenAI互換の任意のアドレス。","autoでは、使用中のプロバイダーの代わりに次のプロバイダーが応答します。キーはブラウザーから各プロバイダーへ直接送信されます。","ローカルサーバーとキーを同期","この端末にAPIキーを保存","オフの場合、タブを閉じるとキーは消去されます。共有PCではオフにしてください。","すべて","有効","キー不要","キー不要のプロバイダーをすべて有効化","すべて無効化","{total}件中{on}件が有効","有効なプロバイダーはありません。","一致するプロバイダーはありません。","サービスを接続するとチャットとAgentからツールを利用できます。ログイン情報はローカルAI Monster Routerで暗号化され、このサイトには保存されません。","何を作りましょう？","フォルダーを開く","プロンプト集","オープンなプロンプトのローカル集です。検索、コピー、個人ライブラリへの保存ができます。","プロンプトを検索…","すべてのカテゴリ","保存したプロンプト","プロンプトを保存","チャットで使う","Agentで使う","ライブラリに追加","もっと読み込む"],
    "zh-CN": ["回答来自哪里","此浏览器","启用多个提供商，无需安装。","本地服务器","由电脑上的路由器选择提供商。","自定义 API","任何兼容 OpenAI 的地址。","选择 auto 时，如果某个提供商繁忙，就由下一个提供商响应。密钥会从浏览器直接发送给对应提供商。","与本地服务器同步密钥","在此设备上记住 API 密钥","关闭后，关闭标签页时密钥会被清除。请勿在公用电脑上启用。","全部","已启用","无需密钥","启用所有免密提供商","全部关闭","已启用 {on}/{total}","尚未启用任何提供商。","没有匹配的提供商。","连接服务后，聊天和 Agent 即可使用其工具。登录信息会加密保存在本地 AI Monster Router 中；本网站不会存储插件凭据。","我们要构建什么？","打开文件夹","提示词库","本地开放提示词集合。可搜索、复制或保存到个人库。","搜索提示词…","所有类别","已保存的提示词","保存提示词","在聊天中使用","在 Agent 中使用","添加到我的库","加载更多"],
    ko: ["답변을 제공하는 곳","이 브라우저","여러 제공업체를 켜세요. 설치할 필요가 없습니다.","로컬 서버","컴퓨터의 라우터가 제공업체를 선택합니다.","사용자 지정 API","OpenAI 호환 주소라면 무엇이든 가능합니다.","auto를 선택하면 한 제공업체가 바쁠 때 다음 제공업체가 응답합니다. 키는 브라우저에서 제공업체로 직접 전송됩니다.","로컬 서버와 키 동기화","이 기기에 API 키 기억","끄면 탭을 닫을 때 키가 삭제됩니다. 공용 컴퓨터에서는 끄세요.","전체","켜짐","키 필요 없음","키 없이 모두 켜기","모두 끄기","{total}개 중 {on}개 켜짐","켜진 제공업체가 없습니다.","일치하는 제공업체가 없습니다.","서비스를 연결하면 채팅과 Agent에서 도구를 사용할 수 있습니다. 로그인 정보는 로컬 AI Monster Router에 암호화되어 저장되며 이 웹사이트에는 플러그인 자격 증명이 저장되지 않습니다.","무엇을 만들어 볼까요?","폴더 열기","프롬프트 모음","공개 프롬프트의 로컬 모음입니다. 검색, 복사하거나 개인 라이브러리에 저장하세요.","프롬프트 검색…","모든 카테고리","저장한 프롬프트","프롬프트 저장","채팅에서 사용","Agent에서 사용","내 라이브러리에 추가","더 불러오기"],
    ar: ["مصدر الإجابات","هذا المتصفح","فعّل عدة مزوّدين. لا حاجة إلى التثبيت.","الخادم المحلي","يختار الموجّه على جهازك المزوّد.","واجهة API مخصصة","أي عنوان متوافق مع OpenAI.","عند اختيار auto، يجيب المزوّد التالي إذا كان أحدهم مشغولاً. تنتقل المفاتيح مباشرة من المتصفح إلى المزوّد.","مزامنة المفاتيح مع الخادم المحلي","تذكّر مفاتيح API على هذا الجهاز","عند الإيقاف تُنسى المفاتيح عند إغلاق علامة التبويب. لا تفعّله على جهاز مشترك.","الكل","مفعّل","لا يحتاج إلى مفتاح","تفعيل الكل دون مفتاح","إيقاف الكل","{on} من {total} مفعّل","لا يوجد مزوّد مفعّل بعد.","لا توجد مزوّدات مطابقة.","اربط الخدمات لمنح الدردشة وAgent إمكانية استخدام أدواتها. تُشفّر عمليات تسجيل الدخول في AI Monster Router المحلي ولا تُخزّن بيانات الإضافات على هذا الموقع.","ماذا سنبني؟","فتح مجلد","مجموعة المطالبات","مجموعة محلية من المطالبات المفتوحة. ابحث عنها أو انسخها أو احفظها في مكتبتك.","ابحث في مجموعة المطالبات…","كل الفئات","المطالبات المحفوظة","حفظ مطالبة","استخدم في الدردشة","استخدم في Agent","أضف إلى مكتبتي","تحميل المزيد"],
    hi: ["जवाब कहाँ से आते हैं","यह ब्राउज़र","कई प्रदाताओं को चालू करें। कुछ इंस्टॉल करने की ज़रूरत नहीं।","स्थानीय सर्वर","आपके कंप्यूटर का राउटर प्रदाता चुनता है।","कस्टम API","कोई भी OpenAI-संगत पता।","auto चुने जाने पर व्यस्त प्रदाता की जगह अगला प्रदाता जवाब देता है। कुंजियाँ ब्राउज़र से सीधे प्रदाता को भेजी जाती हैं।","स्थानीय सर्वर के साथ कुंजियाँ सिंक करें","इस डिवाइस पर API कुंजियाँ याद रखें","बंद होने पर टैब बंद करते ही कुंजियाँ भूल जाती हैं। साझा कंप्यूटर पर इसे बंद रखें।","सभी","चालू","कुंजी की आवश्यकता नहीं","बिना कुंजी वाले सभी चालू करें","सभी बंद करें","{total} में से {on} चालू","अभी कोई प्रदाता चालू नहीं है।","कोई मेल खाता प्रदाता नहीं मिला।","सेवाएँ जोड़ें ताकि चैट और Agent उनके टूल इस्तेमाल कर सकें। लॉगिन आपके स्थानीय AI Monster Router में एन्क्रिप्ट रहते हैं; इस वेबसाइट पर प्लगइन क्रेडेंशियल संग्रहीत नहीं होते।","हम क्या बनाएँ?","फ़ोल्डर खोलें","प्रॉम्प्ट संग्रह","खुले प्रॉम्प्ट का स्थानीय संग्रह। खोजें, कॉपी करें या अपनी लाइब्रेरी में सहेजें।","संग्रह में खोजें…","सभी श्रेणियाँ","सहेजे गए प्रॉम्प्ट","प्रॉम्प्ट सहेजें","चैट में उपयोग करें","Agent में उपयोग करें","मेरी लाइब्रेरी में जोड़ें","और लोड करें"],
    sv: ["Var svaren kommer ifrån","Den här webbläsaren","Aktivera flera leverantörer. Inget behöver installeras.","Lokal server","Routern på din dator väljer leverantör.","Anpassat API","Valfri OpenAI-kompatibel adress.","Med auto svarar nästa leverantör när en är upptagen. Nycklar skickas direkt från webbläsaren till leverantören.","Synkronisera nycklar med lokal server","Kom ihåg API-nycklar på den här enheten","Av: nycklar glöms när du stänger fliken. Använd inte på en delad dator.","Alla","På","Ingen nyckel krävs","Aktivera alla utan nyckel","Stäng av alla","{on} av {total} aktiva","Inga leverantörer är aktiva ännu.","Inga leverantörer matchar.","Anslut tjänster så att chatt och Agent kan använda deras verktyg. Inloggningar krypteras i din lokala AI Monster Router; inga pluginuppgifter lagras på webbplatsen.","Vad ska vi bygga?","Öppna mapp","Promptsamling","En lokal samling öppna prompts. Sök, kopiera eller spara dem i ditt bibliotek.","Sök i samlingen…","Alla kategorier","Sparade prompts","Spara prompt","Använd i chatten","Använd i Agent","Lägg till i biblioteket","Läs in fler"],
    cs: ["Odkud přicházejí odpovědi","Tento prohlížeč","Zapněte více poskytovatelů. Není třeba nic instalovat.","Místní server","Směrovač ve vašem počítači vybere poskytovatele.","Vlastní API","Libovolná adresa kompatibilní s OpenAI.","Při volbě auto odpoví další poskytovatel, když je jeden zaneprázdněný. Klíče se posílají přímo poskytovatelům.","Synchronizovat klíče s místním serverem","Zapamatovat API klíče na tomto zařízení","Vypnuto: po zavření panelu se klíče zapomenou. Na sdíleném počítači to nezapínejte.","Vše","Zapnuto","Bez klíče","Zapnout všechny bez klíče","Vypnout vše","Zapnuto {on} z {total}","Zatím není zapnutý žádný poskytovatel.","Žádní poskytovatelé neodpovídají.","Připojte služby a zpřístupněte jejich nástroje chatu a Agentu. Přihlášení jsou šifrována v místním AI Monster Routeru; tento web neukládá přihlašovací údaje pluginů.","Co postavíme?","Otevřít složku","Kolekce promptů","Místní kolekce otevřených promptů. Vyhledávejte, kopírujte nebo ukládejte do své knihovny.","Hledat v kolekci…","Všechny kategorie","Uložené prompty","Uložit prompt","Použít v chatu","Použít v Agentu","Přidat do knihovny","Načíst další"],
    ro: ["De unde vin răspunsurile","Acest browser","Activează mai mulți furnizori. Nu trebuie instalat nimic.","Server local","Routerul de pe computer alege furnizorul.","API personalizat","Orice adresă compatibilă cu OpenAI.","Cu auto, următorul furnizor răspunde când unul este ocupat. Cheile sunt trimise direct către furnizor.","Sincronizează cheile cu serverul local","Reține cheile API pe acest dispozitiv","Dezactivat: cheile sunt uitate când închizi fila. Nu activa pe un computer partajat.","Toți","Activ","Nu necesită cheie","Activează toți fără cheie","Dezactivează tot","{on} din {total} activi","Niciun furnizor nu este activ.","Nu există furnizori potriviți.","Conectează servicii pentru ca chatul și Agent să le poată folosi instrumentele. Autentificările sunt criptate în AI Monster Router local; site-ul nu stochează acreditări de plugin.","Ce construim?","Deschide folderul","Colecție de prompturi","O colecție locală de prompturi deschise. Caută, copiază sau salvează în biblioteca personală.","Caută în colecție…","Toate categoriile","Prompturi salvate","Salvează un prompt","Folosește în chat","Folosește în Agent","Adaugă în biblioteca mea","Încarcă mai multe"],
    vi: ["Câu trả lời đến từ đâu","Trình duyệt này","Bật nhiều nhà cung cấp. Không cần cài đặt.","Máy chủ cục bộ","Bộ định tuyến trên máy tính sẽ chọn nhà cung cấp.","API tùy chỉnh","Bất kỳ địa chỉ tương thích OpenAI nào.","Khi chọn auto, nhà cung cấp tiếp theo sẽ trả lời nếu nhà cung cấp hiện tại bận. Khóa được gửi trực tiếp từ trình duyệt đến nhà cung cấp.","Đồng bộ khóa với máy chủ cục bộ","Ghi nhớ khóa API trên thiết bị này","Tắt: khóa sẽ bị quên khi đóng tab. Không bật trên máy tính dùng chung.","Tất cả","Đang bật","Không cần khóa","Bật tất cả nhà cung cấp không cần khóa","Tắt tất cả","Đang bật {on}/{total}","Chưa có nhà cung cấp nào được bật.","Không tìm thấy nhà cung cấp phù hợp.","Kết nối dịch vụ để chat và Agent sử dụng công cụ của chúng. Thông tin đăng nhập được mã hóa trong AI Monster Router cục bộ; trang web không lưu thông tin xác thực plugin.","Chúng ta sẽ xây dựng gì?","Mở thư mục","Bộ sưu tập prompt","Bộ sưu tập prompt mở được lưu cục bộ. Tìm kiếm, sao chép hoặc lưu vào thư viện cá nhân.","Tìm trong bộ sưu tập…","Tất cả danh mục","Prompt đã lưu","Lưu prompt","Dùng trong chat","Dùng trong Agent","Thêm vào thư viện","Tải thêm"]
  };
  Object.entries(coreValues).forEach(([code, values]) => {
    const dictionary = Object.fromEntries(coreKeys.map((key, index) => [key, values[index]]));
    translations[code] = { ...(translations[code] || {}), ...dictionary };
  });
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
  Object.assign(en,{
    "picker.chooseModel":"Choose a model","picker.search":"Search models…","picker.agentModel":"Agent model","picker.agentFailover":"Agent · auto fallback","picker.coordinatorModel":"Coordinator model",
    "agent.routeFallback":"Rate limit or provider error · switched {from} → {to}","agent.stepLimit":"The Agent reached its step limit.","agent.continue":"Continue",
    "agent.welcomeHelp":"Open a project folder so the Agent can inspect files and prepare changes for review.","agent.openProject":"Open project folder",
    "search.dialog":"Search AI Monster","search.placeholder":"Search chats, projects, prompts, models…","search.close":"Close","search.navigate":"Navigate","search.open":"Open","search.closeHint":"Close","search.noResults":"No results found.",
    "search.newChatDesc":"Start a new conversation","search.overviewDesc":"Workspace summary and setup","search.providersDesc":"Manage API keys and enabled providers","search.connectionsDesc":"Connected accounts and integrations","search.modelsDesc":"Browse available models","search.chatsDesc":"Find saved conversations","search.agentDesc":"Edit a local project folder","search.swarmDesc":"Run a coordinated team of agents","search.connectDesc":"Connect AI Monster to coding tools","search.activityDesc":"Recent requests and model usage","search.projectsDesc":"Open saved workspaces","search.libraryDesc":"Saved prompts and templates","search.routerDesc":"Local Router status and health","search.settingsDesc":"Preferences, privacy, and local server",
    "picker.automatic":"Automatic routing","picker.presets":"Your presets","picker.available":"Available models","picker.noMatches":"No matching models","picker.noModels":"No models available yet","picker.trySearch":"Try another model name or provider.",
    "providers.customApi":"Connect a custom OpenAI-compatible API",
    "activity.savedEmpty":"No requests recorded yet. Activity is saved on this device.",
    "activity.requests":"requests","activity.mostUsed":"Most used model","activity.clearModelFilter":"Clear model filter","activity.shown":"{count} shown",
    "activity.noMatches":"No requests match these filters.","activity.time":"Time","activity.model":"Model","activity.result":"Result","activity.duration":"Duration","activity.success":"Success","activity.failedLabel":"Failed",
    "activity.clear":"Clear activity","activity.successful":"Successful","activity.failed":"Failed","activity.modelsUsed":"models used","activity.all":"All",
    "activity.anyDuration":"Any duration","activity.under1":"Under 1 s","activity.1to5":"1–5 s","activity.5to15":"5–15 s","activity.over15":"Over 15 s","activity.recent":"Recent requests",
    "providers.syncSummary":"One provider list · connect the local server to share keys with your computer.","providers.syncOn":"Browser and local-server keys are kept in sync; each provider appears once.","providers.syncOff":"Both key stores are visible here. Use Sync keys to copy only missing keys."

  });
  Object.assign(translations.ru,{
    "picker.chooseModel":"Выберите модель","picker.search":"Поиск моделей…","picker.agentModel":"Модель агента","picker.agentFailover":"Агент · автообход лимитов","picker.coordinatorModel":"Модель координатора",
    "agent.routeFallback":"Лимит или ошибка провайдера · переключено: {from} → {to}","agent.stepLimit":"Агент достиг лимита шагов.","agent.continue":"Продолжить",
    "agent.welcomeHelp":"Открой папку проекта: Агент изучит файлы и подготовит изменения для проверки.","agent.openProject":"Открыть папку проекта",
    "search.dialog":"Поиск по AI Monster","search.placeholder":"Поиск чатов, проектов, промптов, моделей…","search.close":"Закрыть","search.navigate":"Навигация","search.open":"Открыть","search.closeHint":"Закрыть","search.noResults":"Ничего не найдено.",
    "search.newChatDesc":"Начать новый диалог","search.overviewDesc":"Сводка рабочего пространства и настройка","search.providersDesc":"Управление API-ключами и провайдерами","search.connectionsDesc":"Подключённые аккаунты и интеграции","search.modelsDesc":"Каталог доступных моделей","search.chatsDesc":"Поиск сохранённых диалогов","search.agentDesc":"Работа с файлами локального проекта","search.swarmDesc":"Запуск команды специализированных агентов","search.connectDesc":"Подключение AI Monster к инструментам разработки","search.activityDesc":"Последние запросы и использование моделей","search.projectsDesc":"Открыть сохранённые проекты","search.libraryDesc":"Сохранённые промпты и шаблоны","search.routerDesc":"Состояние локального Router","search.settingsDesc":"Настройки, приватность и локальный сервер",
    "picker.automatic":"Автоматическая маршрутизация","picker.presets":"Ваши пресеты","picker.available":"Доступные модели","picker.noMatches":"Модели не найдены","picker.noModels":"Пока нет доступных моделей","picker.trySearch":"Попробуйте другое название модели или провайдера.",
    "providers.customApi":"Подключить собственный OpenAI-совместимый API",
    "activity.savedEmpty":"Запросов пока нет. История активности сохраняется на этом устройстве.",
    "activity.requests":"запросов","activity.mostUsed":"Частая модель","activity.clearModelFilter":"Сбросить фильтр модели","activity.shown":"Показано: {count}",
    "activity.noMatches":"Нет запросов, подходящих под фильтры.","activity.time":"Время","activity.model":"Модель","activity.result":"Результат","activity.duration":"Длительность","activity.success":"Успешно","activity.failedLabel":"Ошибка",
    "activity.clear":"Очистить активность","activity.successful":"Успешные","activity.failed":"С ошибкой","activity.modelsUsed":"использовано моделей","activity.all":"Все",
    "activity.anyDuration":"Любая длительность","activity.under1":"Меньше 1 с","activity.1to5":"1–5 с","activity.5to15":"5–15 с","activity.over15":"Больше 15 с","activity.recent":"Последние запросы",
    "providers.syncSummary":"Единый список провайдеров · подключите локальный сервер, чтобы синхронизировать ключи.","providers.syncOn":"Ключи браузера и локального сервера синхронизируются; каждый провайдер показан один раз.","providers.syncOff":"Здесь показаны оба хранилища ключей. Нажмите «Синхронизировать», чтобы скопировать только отсутствующие ключи."

  });
  Object.assign(translations.fr,{"picker.chooseModel":"Choisir un modèle","picker.search":"Rechercher des modèles…","picker.agentModel":"Modèle de l’agent","picker.coordinatorModel":"Modèle coordinateur","picker.automatic":"Routage automatique","picker.presets":"Vos préréglages","picker.available":"Modèles disponibles","picker.noMatches":"Aucun modèle correspondant","picker.noModels":"Aucun modèle disponible","picker.trySearch":"Essayez un autre nom de modèle ou fournisseur.","providers.customApi":"Connecter une API OpenAI personnalisée","activity.clear":"Effacer l’activité","activity.successful":"Réussies","activity.failed":"Échouées","activity.modelsUsed":"modèles utilisés","activity.all":"Toutes","activity.anyDuration":"Toutes durées","activity.under1":"Moins de 1 s","activity.1to5":"1–5 s","activity.5to15":"5–15 s","activity.over15":"Plus de 15 s","activity.recent":"Requêtes récentes","activity.result":"Résultat"});
  Object.assign(translations.de,{"picker.chooseModel":"Modell auswählen","picker.search":"Modelle suchen…","picker.agentModel":"Agentenmodell","picker.coordinatorModel":"Koordinatormodell","picker.automatic":"Automatisches Routing","picker.presets":"Eigene Presets","picker.available":"Verfügbare Modelle","picker.noMatches":"Keine passenden Modelle","picker.noModels":"Noch keine Modelle verfügbar","picker.trySearch":"Anderen Modellnamen oder Anbieter versuchen.","providers.customApi":"Eigene OpenAI-kompatible API verbinden","activity.clear":"Aktivität löschen","activity.successful":"Erfolgreich","activity.failed":"Fehlgeschlagen","activity.modelsUsed":"verwendete Modelle","activity.all":"Alle","activity.anyDuration":"Beliebige Dauer","activity.under1":"Unter 1 s","activity.1to5":"1–5 s","activity.5to15":"5–15 s","activity.over15":"Über 15 s","activity.recent":"Letzte Anfragen","activity.result":"Ergebnis"});
  en["providers.addCustomEndpoint"] = "Add a custom API endpoint";
  en["providers.customEndpointHelp"] = "After connecting, this endpoint appears in the same provider list above.";
  en["picker.manageProviders"] = "Manage providers";
  translations.ru = { ...(translations.ru || {}), "providers.addCustomEndpoint": "Добавить свой API endpoint", "providers.customEndpointHelp": "После подключения endpoint появится в общем списке провайдеров выше.", "picker.manageProviders": "Управление провайдерами" };
  const extraModelTranslations = {
  "en": {
    "models.tabModels": "Models",
    "models.tabPresets": "Presets",
    "common.refreshModels": "Refresh models",
    "common.refreshPresets": "Refresh presets",
    "models.customPresets": "Model presets",
    "models.localConfig": "Local config",
    "models.presetName": "Preset name",
    "models.presetModels": "Models · one per line",
    "models.automaticFallback": "Automatic fallback",
    "models.savePreset": "Save preset",
    "models.connectLocalToLoad": "Connect to the local AI Monster to load your saved models.",
    "swarm.intro": "A coordinated team of specialist models. Parallel implementation, conflict resolution and independent review.",
    "swarm.workspace": "Workspace",
    "swarm.workspaceHelp": "Your folder stays on this device until a worker reads a file.",
    "swarm.openWorkspace": "Open workspace",
    "swarm.emptyWorkspace": "Empty workspace",
    "swarm.teamActivity": "Team activity",
    "swarm.teamActivityHelp": "Live status and each specialist’s file operations.",
    "swarm.reviews": "Independent reviews",
    "swarm.reviewsHelp": "Read-only reviewers challenge the staged solution.",
    "swarm.executionLog": "Execution log",
    "swarm.executionLogHelp": "Coordinator, workers, merge and review events.",
    "swarm.ready": "Ready when you are.",
    "swarm.delivery": "Delivery",
    "swarm.newRun": "New run",
    "swarm.run": "Run Swarm",
    "swarm.stop": "Stop",
    "swarm.routeFallback": "{worker} switched route: {from} → {to}",
    "agent.routeFallback": "Provider limit; switched {from} → {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "ru": {
    "models.tabModels": "Модели",
    "models.tabPresets": "Пресеты",
    "common.refreshModels": "Обновить модели",
    "common.refreshPresets": "Обновить пресеты",
    "models.customPresets": "Пресеты моделей",
    "models.localConfig": "Локальная конфигурация",
    "models.presetName": "Название пресета",
    "models.presetModels": "Модели · по одной на строку",
    "models.automaticFallback": "Автоматическое переключение",
    "models.savePreset": "Сохранить пресет",
    "models.connectLocalToLoad": "Подключите локальный AI Monster, чтобы загрузить сохранённые модели.",
    "swarm.intro": "Команда специализированных моделей: параллельная реализация, разрешение конфликтов и независимая проверка.",
    "swarm.workspace": "Рабочая папка",
    "swarm.workspaceHelp": "Папка остаётся на устройстве, пока агент не прочитает файл.",
    "swarm.openWorkspace": "Открыть папку",
    "swarm.emptyWorkspace": "Пустая папка",
    "swarm.teamActivity": "Активность команды",
    "swarm.teamActivityHelp": "Статусы и операции каждого специалиста в реальном времени.",
    "swarm.reviews": "Независимые проверки",
    "swarm.reviewsHelp": "Ревьюеры проверяют подготовленные изменения, не редактируя файлы.",
    "swarm.executionLog": "Журнал выполнения",
    "swarm.executionLogHelp": "События координатора, исполнителей, объединения и проверки.",
    "swarm.ready": "Готово к запуску.",
    "swarm.delivery": "Результат",
    "swarm.newRun": "Новый запуск",
    "swarm.run": "Запустить Рой",
    "swarm.stop": "Остановить",
    "swarm.routeFallback": "{worker}: маршрут изменён: {from} → {to}",
    "agent.routeFallback": "Лимит провайдера; переключено с {from} на {to}",
    "history.modeAgent": "Агент",
    "history.modeSwarm": "Рой",
    "history.modeChat": "Чат"
  },
  "fr": {
    "models.tabModels": "Modèles",
    "models.tabPresets": "Préréglages",
    "common.refreshModels": "Actualiser les modèles",
    "common.refreshPresets": "Actualiser les préréglages",
    "models.customPresets": "Préréglages de modèles",
    "models.localConfig": "Configuration locale",
    "models.presetName": "Nom du préréglage",
    "models.presetModels": "Modèles · un par ligne",
    "models.automaticFallback": "Basculement automatique",
    "models.savePreset": "Enregistrer le préréglage",
    "models.connectLocalToLoad": "Connectez-vous à l’AI Monster local pour charger vos modèles enregistrés.",
    "swarm.intro": "Une équipe de modèles spécialisés : travail parallèle, résolution des conflits et revue indépendante.",
    "swarm.workspace": "Espace de travail",
    "swarm.workspaceHelp": "Votre dossier reste sur cet appareil jusqu’à ce qu’un agent lise un fichier.",
    "swarm.openWorkspace": "Ouvrir l’espace",
    "swarm.emptyWorkspace": "Espace vide",
    "swarm.teamActivity": "Activité de l’équipe",
    "swarm.teamActivityHelp": "Statut en direct et opérations de chaque spécialiste.",
    "swarm.reviews": "Revues indépendantes",
    "swarm.reviewsHelp": "Des réviseurs en lecture seule examinent la solution proposée.",
    "swarm.executionLog": "Journal d’exécution",
    "swarm.executionLogHelp": "Événements du coordinateur, des agents, de la fusion et de la revue.",
    "swarm.ready": "Prêt à démarrer.",
    "swarm.delivery": "Livraison",
    "swarm.newRun": "Nouvelle exécution",
    "swarm.run": "Lancer Swarm",
    "swarm.stop": "Arrêter",
    "swarm.routeFallback": "{worker} a changé de route : {from} → {to}",
    "agent.routeFallback": "Limite du fournisseur ; passage de {from} à {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "de": {
    "models.tabModels": "Modelle",
    "models.tabPresets": "Vorlagen",
    "common.refreshModels": "Modelle aktualisieren",
    "common.refreshPresets": "Vorlagen aktualisieren",
    "models.customPresets": "Modellvorlagen",
    "models.localConfig": "Lokale Konfiguration",
    "models.presetName": "Vorlagenname",
    "models.presetModels": "Modelle · eines pro Zeile",
    "models.automaticFallback": "Automatischer Fallback",
    "models.savePreset": "Vorlage speichern",
    "models.connectLocalToLoad": "Verbinde AI Monster lokal, um gespeicherte Modelle zu laden.",
    "swarm.intro": "Ein Team spezialisierter Modelle: parallele Umsetzung, Konfliktlösung und unabhängige Prüfung.",
    "swarm.workspace": "Arbeitsbereich",
    "swarm.workspaceHelp": "Dein Ordner bleibt auf diesem Gerät, bis ein Agent eine Datei liest.",
    "swarm.openWorkspace": "Arbeitsbereich öffnen",
    "swarm.emptyWorkspace": "Leerer Arbeitsbereich",
    "swarm.teamActivity": "Teamaktivität",
    "swarm.teamActivityHelp": "Live-Status und Dateiaktionen jedes Spezialisten.",
    "swarm.reviews": "Unabhängige Prüfungen",
    "swarm.reviewsHelp": "Nur lesende Prüfer kontrollieren die bereitgestellte Lösung.",
    "swarm.executionLog": "Ausführungsprotokoll",
    "swarm.executionLogHelp": "Ereignisse von Koordinator, Agenten, Zusammenführung und Prüfung.",
    "swarm.ready": "Bereit, wenn du es bist.",
    "swarm.delivery": "Ergebnis",
    "swarm.newRun": "Neuer Lauf",
    "swarm.run": "Swarm starten",
    "swarm.stop": "Stoppen",
    "swarm.routeFallback": "{worker} wechselte die Route: {from} → {to}",
    "agent.routeFallback": "Provider-Limit; Wechsel von {from} zu {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "es": {
    "models.tabModels": "Modelos",
    "models.tabPresets": "Preajustes",
    "common.refreshModels": "Actualizar modelos",
    "common.refreshPresets": "Actualizar preajustes",
    "models.customPresets": "Preajustes de modelos",
    "models.localConfig": "Configuración local",
    "models.presetName": "Nombre del preajuste",
    "models.presetModels": "Modelos · uno por línea",
    "models.automaticFallback": "Alternancia automática",
    "models.savePreset": "Guardar preajuste",
    "models.connectLocalToLoad": "Conecta AI Monster local para cargar tus modelos guardados.",
    "swarm.intro": "Equipo coordinado de modelos especializados: implementación paralela, resolución de conflictos y revisión independiente.",
    "swarm.workspace": "Espacio de trabajo",
    "swarm.workspaceHelp": "Tu carpeta permanece en este dispositivo hasta que un agente lea un archivo.",
    "swarm.openWorkspace": "Abrir espacio",
    "swarm.emptyWorkspace": "Espacio vacío",
    "swarm.teamActivity": "Actividad del equipo",
    "swarm.teamActivityHelp": "Estado en directo y operaciones de archivos de cada especialista.",
    "swarm.reviews": "Revisiones independientes",
    "swarm.reviewsHelp": "Revisores de solo lectura evalúan la solución preparada.",
    "swarm.executionLog": "Registro de ejecución",
    "swarm.executionLogHelp": "Eventos del coordinador, trabajadores, integración y revisión.",
    "swarm.ready": "Listo cuando quieras.",
    "swarm.delivery": "Entrega",
    "swarm.newRun": "Nueva ejecución",
    "swarm.run": "Ejecutar Swarm",
    "swarm.stop": "Detener",
    "swarm.routeFallback": "{worker} cambió de ruta: {from} → {to}",
    "agent.routeFallback": "Límite del proveedor; cambio de {from} a {to}",
    "history.modeAgent": "Agente",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "pt-BR": {
    "models.tabModels": "Modelos",
    "models.tabPresets": "Predefinições",
    "common.refreshModels": "Atualizar modelos",
    "common.refreshPresets": "Atualizar predefinições",
    "models.customPresets": "Predefinições de modelos",
    "models.localConfig": "Configuração local",
    "models.presetName": "Nome da predefinição",
    "models.presetModels": "Modelos · um por linha",
    "models.automaticFallback": "Alternância automática",
    "models.savePreset": "Salvar predefinição",
    "models.connectLocalToLoad": "Conecte o AI Monster local para carregar seus modelos salvos.",
    "swarm.intro": "Equipe coordenada de modelos especializados: implementação paralela, resolução de conflitos e revisão independente.",
    "swarm.workspace": "Espaço de trabalho",
    "swarm.workspaceHelp": "Sua pasta permanece neste dispositivo até que um agente leia um arquivo.",
    "swarm.openWorkspace": "Abrir espaço",
    "swarm.emptyWorkspace": "Espaço vazio",
    "swarm.teamActivity": "Atividade da equipe",
    "swarm.teamActivityHelp": "Status ao vivo e operações de arquivos de cada especialista.",
    "swarm.reviews": "Revisões independentes",
    "swarm.reviewsHelp": "Revisores somente leitura avaliam a solução preparada.",
    "swarm.executionLog": "Registro de execução",
    "swarm.executionLogHelp": "Eventos do coordenador, agentes, integração e revisão.",
    "swarm.ready": "Pronto quando quiser.",
    "swarm.delivery": "Entrega",
    "swarm.newRun": "Nova execução",
    "swarm.run": "Executar Swarm",
    "swarm.stop": "Parar",
    "swarm.routeFallback": "{worker} mudou de rota: {from} → {to}",
    "agent.routeFallback": "Limite do provedor; alternado de {from} para {to}",
    "history.modeAgent": "Agente",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "it": {
    "models.tabModels": "Modelli",
    "models.tabPresets": "Preset",
    "common.refreshModels": "Aggiorna modelli",
    "common.refreshPresets": "Aggiorna preset",
    "models.customPresets": "Preset dei modelli",
    "models.localConfig": "Configurazione locale",
    "models.presetName": "Nome preset",
    "models.presetModels": "Modelli · uno per riga",
    "models.automaticFallback": "Fallback automatico",
    "models.savePreset": "Salva preset",
    "models.connectLocalToLoad": "Connetti AI Monster locale per caricare i modelli salvati.",
    "swarm.intro": "Team coordinato di modelli specializzati: implementazione parallela, risoluzione dei conflitti e revisione indipendente.",
    "swarm.workspace": "Area di lavoro",
    "swarm.workspaceHelp": "La cartella resta su questo dispositivo finché un agente non legge un file.",
    "swarm.openWorkspace": "Apri area di lavoro",
    "swarm.emptyWorkspace": "Area vuota",
    "swarm.teamActivity": "Attività del team",
    "swarm.teamActivityHelp": "Stato in tempo reale e operazioni sui file di ogni specialista.",
    "swarm.reviews": "Revisioni indipendenti",
    "swarm.reviewsHelp": "I revisori in sola lettura verificano la soluzione preparata.",
    "swarm.executionLog": "Registro esecuzione",
    "swarm.executionLogHelp": "Eventi di coordinatore, agenti, integrazione e revisione.",
    "swarm.ready": "Pronto quando vuoi.",
    "swarm.delivery": "Consegna",
    "swarm.newRun": "Nuova esecuzione",
    "swarm.run": "Avvia Swarm",
    "swarm.stop": "Ferma",
    "swarm.routeFallback": "{worker} ha cambiato percorso: {from} → {to}",
    "agent.routeFallback": "Limite del provider; passaggio da {from} a {to}",
    "history.modeAgent": "Agente",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "nl": {
    "models.tabModels": "Modellen",
    "models.tabPresets": "Voorinstellingen",
    "common.refreshModels": "Modellen vernieuwen",
    "common.refreshPresets": "Voorinstellingen vernieuwen",
    "models.customPresets": "Modelvoorinstellingen",
    "models.localConfig": "Lokale configuratie",
    "models.presetName": "Naam voorinstelling",
    "models.presetModels": "Modellen · één per regel",
    "models.automaticFallback": "Automatische fallback",
    "models.savePreset": "Voorinstelling opslaan",
    "models.connectLocalToLoad": "Verbind de lokale AI Monster om je opgeslagen modellen te laden.",
    "swarm.intro": "Een gecoördineerd team van gespecialiseerde modellen: parallel bouwen, conflicten oplossen en onafhankelijk beoordelen.",
    "swarm.workspace": "Werkruimte",
    "swarm.workspaceHelp": "Je map blijft op dit apparaat totdat een agent een bestand leest.",
    "swarm.openWorkspace": "Werkruimte openen",
    "swarm.emptyWorkspace": "Lege werkruimte",
    "swarm.teamActivity": "Teamactiviteit",
    "swarm.teamActivityHelp": "Live status en bestandsbewerkingen van elke specialist.",
    "swarm.reviews": "Onafhankelijke beoordelingen",
    "swarm.reviewsHelp": "Reviewers met alleen-lezen toegang controleren de voorgestelde oplossing.",
    "swarm.executionLog": "Uitvoeringslogboek",
    "swarm.executionLogHelp": "Gebeurtenissen van coördinator, medewerkers, samenvoegen en review.",
    "swarm.ready": "Klaar wanneer je bent.",
    "swarm.delivery": "Oplevering",
    "swarm.newRun": "Nieuwe run",
    "swarm.run": "Swarm starten",
    "swarm.stop": "Stoppen",
    "swarm.routeFallback": "{worker} wisselde route: {from} → {to}",
    "agent.routeFallback": "Providerlimiet; overgeschakeld van {from} naar {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "pl": {
    "models.tabModels": "Modele",
    "models.tabPresets": "Presety",
    "common.refreshModels": "Odśwież modele",
    "common.refreshPresets": "Odśwież presety",
    "models.customPresets": "Presety modeli",
    "models.localConfig": "Konfiguracja lokalna",
    "models.presetName": "Nazwa presetu",
    "models.presetModels": "Modele · po jednym w wierszu",
    "models.automaticFallback": "Automatyczne przełączanie",
    "models.savePreset": "Zapisz preset",
    "models.connectLocalToLoad": "Połącz lokalny AI Monster, aby wczytać zapisane modele.",
    "swarm.intro": "Zespół wyspecjalizowanych modeli: równoległa implementacja, rozwiązywanie konfliktów i niezależny przegląd.",
    "swarm.workspace": "Obszar roboczy",
    "swarm.workspaceHelp": "Folder pozostaje na tym urządzeniu, dopóki agent nie odczyta pliku.",
    "swarm.openWorkspace": "Otwórz obszar",
    "swarm.emptyWorkspace": "Pusty obszar",
    "swarm.teamActivity": "Aktywność zespołu",
    "swarm.teamActivityHelp": "Bieżący status i operacje plikowe każdego specjalisty.",
    "swarm.reviews": "Niezależne przeglądy",
    "swarm.reviewsHelp": "Recenzenci tylko do odczytu sprawdzają przygotowane rozwiązanie.",
    "swarm.executionLog": "Dziennik wykonania",
    "swarm.executionLogHelp": "Zdarzenia koordynatora, agentów, scalania i przeglądu.",
    "swarm.ready": "Gotowe, gdy będziesz.",
    "swarm.delivery": "Wynik",
    "swarm.newRun": "Nowe uruchomienie",
    "swarm.run": "Uruchom Swarm",
    "swarm.stop": "Zatrzymaj",
    "swarm.routeFallback": "{worker} zmienił trasę: {from} → {to}",
    "agent.routeFallback": "Limit dostawcy; przełączono z {from} na {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Czat"
  },
  "uk": {
    "models.tabModels": "Моделі",
    "models.tabPresets": "Пресети",
    "common.refreshModels": "Оновити моделі",
    "common.refreshPresets": "Оновити пресети",
    "models.customPresets": "Пресети моделей",
    "models.localConfig": "Локальна конфігурація",
    "models.presetName": "Назва пресету",
    "models.presetModels": "Моделі · по одній у рядку",
    "models.automaticFallback": "Автоматичне перемикання",
    "models.savePreset": "Зберегти пресет",
    "models.connectLocalToLoad": "Підключіть локальний AI Monster, щоб завантажити збережені моделі.",
    "swarm.intro": "Команда спеціалізованих моделей: паралельна реалізація, розв’язання конфліктів і незалежна перевірка.",
    "swarm.workspace": "Робоча папка",
    "swarm.workspaceHelp": "Папка залишається на цьому пристрої, доки агент не прочитає файл.",
    "swarm.openWorkspace": "Відкрити папку",
    "swarm.emptyWorkspace": "Порожня папка",
    "swarm.teamActivity": "Активність команди",
    "swarm.teamActivityHelp": "Поточні статуси й файлові операції кожного спеціаліста.",
    "swarm.reviews": "Незалежні перевірки",
    "swarm.reviewsHelp": "Рецензенти лише для читання перевіряють підготовлене рішення.",
    "swarm.executionLog": "Журнал виконання",
    "swarm.executionLogHelp": "Події координатора, виконавців, об’єднання та перевірки.",
    "swarm.ready": "Готово до запуску.",
    "swarm.delivery": "Результат",
    "swarm.newRun": "Новий запуск",
    "swarm.run": "Запустити Рій",
    "swarm.stop": "Зупинити",
    "swarm.routeFallback": "{worker} змінив маршрут: {from} → {to}",
    "agent.routeFallback": "Ліміт провайдера; перемкнено з {from} на {to}",
    "history.modeAgent": "Агент",
    "history.modeSwarm": "Рій",
    "history.modeChat": "Чат"
  },
  "tr": {
    "models.tabModels": "Modeller",
    "models.tabPresets": "Hazır ayarlar",
    "common.refreshModels": "Modelleri yenile",
    "common.refreshPresets": "Hazır ayarları yenile",
    "models.customPresets": "Model hazır ayarları",
    "models.localConfig": "Yerel yapılandırma",
    "models.presetName": "Hazır ayar adı",
    "models.presetModels": "Modeller · her satıra bir tane",
    "models.automaticFallback": "Otomatik geçiş",
    "models.savePreset": "Hazır ayarı kaydet",
    "models.connectLocalToLoad": "Kaydedilmiş modellerinizi yüklemek için yerel AI Monster'a bağlanın.",
    "swarm.intro": "Uzman modellerden oluşan koordineli ekip: paralel uygulama, çakışma çözümü ve bağımsız inceleme.",
    "swarm.workspace": "Çalışma alanı",
    "swarm.workspaceHelp": "Bir aracı dosyayı okuyana kadar klasörünüz bu cihazda kalır.",
    "swarm.openWorkspace": "Çalışma alanını aç",
    "swarm.emptyWorkspace": "Boş çalışma alanı",
    "swarm.teamActivity": "Ekip etkinliği",
    "swarm.teamActivityHelp": "Her uzmanın canlı durumu ve dosya işlemleri.",
    "swarm.reviews": "Bağımsız incelemeler",
    "swarm.reviewsHelp": "Salt okunur inceleyiciler hazırlanan çözümü değerlendirir.",
    "swarm.executionLog": "Yürütme günlüğü",
    "swarm.executionLogHelp": "Koordinatör, çalışanlar, birleştirme ve inceleme olayları.",
    "swarm.ready": "Hazır olduğunuzda.",
    "swarm.delivery": "Teslimat",
    "swarm.newRun": "Yeni çalıştırma",
    "swarm.run": "Swarm'ı çalıştır",
    "swarm.stop": "Durdur",
    "swarm.routeFallback": "{worker} rotayı değiştirdi: {from} → {to}",
    "agent.routeFallback": "Sağlayıcı sınırı; {from} yerine {to} kullanıldı",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Sohbet"
  },
  "ja": {
    "models.tabModels": "モデル",
    "models.tabPresets": "プリセット",
    "common.refreshModels": "モデルを更新",
    "common.refreshPresets": "プリセットを更新",
    "models.customPresets": "モデルプリセット",
    "models.localConfig": "ローカル設定",
    "models.presetName": "プリセット名",
    "models.presetModels": "モデル · 1 行に 1 つ",
    "models.automaticFallback": "自動フォールバック",
    "models.savePreset": "プリセットを保存",
    "models.connectLocalToLoad": "保存したモデルを読み込むにはローカル AI Monster に接続してください。",
    "swarm.intro": "専門モデルのチームによる並列実装、競合解決、独立レビュー。",
    "swarm.workspace": "ワークスペース",
    "swarm.workspaceHelp": "エージェントがファイルを読むまでフォルダーはこの端末に保存されます。",
    "swarm.openWorkspace": "ワークスペースを開く",
    "swarm.emptyWorkspace": "空のワークスペース",
    "swarm.teamActivity": "チームのアクティビティ",
    "swarm.teamActivityHelp": "各スペシャリストの状態とファイル操作をリアルタイム表示。",
    "swarm.reviews": "独立レビュー",
    "swarm.reviewsHelp": "読み取り専用のレビュアーが変更案を確認します。",
    "swarm.executionLog": "実行ログ",
    "swarm.executionLogHelp": "コーディネーター、ワーカー、統合、レビューのイベント。",
    "swarm.ready": "準備完了。",
    "swarm.delivery": "成果物",
    "swarm.newRun": "新しい実行",
    "swarm.run": "Swarm を実行",
    "swarm.stop": "停止",
    "swarm.routeFallback": "{worker} のルートを変更: {from} → {to}",
    "agent.routeFallback": "プロバイダー制限。{from} から {to} に切替",
    "history.modeAgent": "エージェント",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "チャット"
  },
  "zh-CN": {
    "models.tabModels": "模型",
    "models.tabPresets": "预设",
    "common.refreshModels": "刷新模型",
    "common.refreshPresets": "刷新预设",
    "models.customPresets": "模型预设",
    "models.localConfig": "本地配置",
    "models.presetName": "预设名称",
    "models.presetModels": "模型 · 每行一个",
    "models.automaticFallback": "自动故障切换",
    "models.savePreset": "保存预设",
    "models.connectLocalToLoad": "连接本地 AI Monster 以加载已保存的模型。",
    "swarm.intro": "由专业模型组成的协作团队：并行实施、冲突解决和独立审查。",
    "swarm.workspace": "工作区",
    "swarm.workspaceHelp": "代理读取文件前，文件夹会保留在此设备上。",
    "swarm.openWorkspace": "打开工作区",
    "swarm.emptyWorkspace": "空工作区",
    "swarm.teamActivity": "团队活动",
    "swarm.teamActivityHelp": "实时状态及每位专家的文件操作。",
    "swarm.reviews": "独立审查",
    "swarm.reviewsHelp": "只读审查者检查暂存的解决方案。",
    "swarm.executionLog": "执行日志",
    "swarm.executionLogHelp": "协调器、工作者、合并和审查事件。",
    "swarm.ready": "准备就绪。",
    "swarm.delivery": "交付",
    "swarm.newRun": "新运行",
    "swarm.run": "运行 Swarm",
    "swarm.stop": "停止",
    "swarm.routeFallback": "{worker} 已切换路由：{from} → {to}",
    "agent.routeFallback": "提供商额度限制；已从 {from} 切换到 {to}",
    "history.modeAgent": "代理",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "聊天"
  },
  "ko": {
    "models.tabModels": "모델",
    "models.tabPresets": "프리셋",
    "common.refreshModels": "모델 새로고침",
    "common.refreshPresets": "프리셋 새로고침",
    "models.customPresets": "모델 프리셋",
    "models.localConfig": "로컬 구성",
    "models.presetName": "프리셋 이름",
    "models.presetModels": "모델 · 한 줄에 하나",
    "models.automaticFallback": "자동 대체",
    "models.savePreset": "프리셋 저장",
    "models.connectLocalToLoad": "저장된 모델을 불러오려면 로컬 AI Monster에 연결하세요.",
    "swarm.intro": "병렬 구현, 충돌 해결 및 독립 검토를 수행하는 전문 모델 팀입니다.",
    "swarm.workspace": "작업 공간",
    "swarm.workspaceHelp": "에이전트가 파일을 읽기 전까지 폴더는 이 기기에 유지됩니다.",
    "swarm.openWorkspace": "작업 공간 열기",
    "swarm.emptyWorkspace": "빈 작업 공간",
    "swarm.teamActivity": "팀 활동",
    "swarm.teamActivityHelp": "각 전문가의 실시간 상태 및 파일 작업입니다.",
    "swarm.reviews": "독립 검토",
    "swarm.reviewsHelp": "읽기 전용 검토자가 준비된 솔루션을 확인합니다.",
    "swarm.executionLog": "실행 로그",
    "swarm.executionLogHelp": "코디네이터, 작업자, 병합 및 검토 이벤트입니다.",
    "swarm.ready": "준비되었습니다.",
    "swarm.delivery": "결과물",
    "swarm.newRun": "새 실행",
    "swarm.run": "Swarm 실행",
    "swarm.stop": "중지",
    "swarm.routeFallback": "{worker} 경로 전환: {from} → {to}",
    "agent.routeFallback": "제공자 한도 초과; {from}에서 {to}로 전환",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "채팅"
  },
  "ar": {
    "models.tabModels": "النماذج",
    "models.tabPresets": "الإعدادات المسبقة",
    "common.refreshModels": "تحديث النماذج",
    "common.refreshPresets": "تحديث الإعدادات المسبقة",
    "models.customPresets": "إعدادات النماذج",
    "models.localConfig": "إعداد محلي",
    "models.presetName": "اسم الإعداد",
    "models.presetModels": "النماذج · نموذج واحد لكل سطر",
    "models.automaticFallback": "التبديل التلقائي",
    "models.savePreset": "حفظ الإعداد",
    "models.connectLocalToLoad": "اتصل بـ AI Monster المحلي لتحميل النماذج المحفوظة.",
    "swarm.intro": "فريق من النماذج المتخصصة يعمل بالتوازي ويحل التعارضات ويجري مراجعة مستقلة.",
    "swarm.workspace": "مساحة العمل",
    "swarm.workspaceHelp": "يبقى مجلدك على هذا الجهاز حتى يقرأ الوكيل ملفًا.",
    "swarm.openWorkspace": "فتح مساحة العمل",
    "swarm.emptyWorkspace": "مساحة عمل فارغة",
    "swarm.teamActivity": "نشاط الفريق",
    "swarm.teamActivityHelp": "الحالة المباشرة وعمليات الملفات لكل متخصص.",
    "swarm.reviews": "مراجعات مستقلة",
    "swarm.reviewsHelp": "يراجع المراجعون للقراءة فقط الحل المقترح.",
    "swarm.executionLog": "سجل التنفيذ",
    "swarm.executionLogHelp": "أحداث المنسق والعاملين والدمج والمراجعة.",
    "swarm.ready": "جاهز عند البدء.",
    "swarm.delivery": "التسليم",
    "swarm.newRun": "تشغيل جديد",
    "swarm.run": "تشغيل Swarm",
    "swarm.stop": "إيقاف",
    "swarm.routeFallback": "{worker} غيّر المسار: {from} → {to}",
    "agent.routeFallback": "حدّ المزود؛ تم التبديل من {from} إلى {to}",
    "history.modeAgent": "الوكيل",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "دردشة"
  },
  "hi": {
    "models.tabModels": "मॉडल",
    "models.tabPresets": "प्रीसेट",
    "common.refreshModels": "मॉडल रीफ़्रेश करें",
    "common.refreshPresets": "प्रीसेट रीफ़्रेश करें",
    "models.customPresets": "मॉडल प्रीसेट",
    "models.localConfig": "स्थानीय कॉन्फ़िगरेशन",
    "models.presetName": "प्रीसेट नाम",
    "models.presetModels": "मॉडल · हर पंक्ति में एक",
    "models.automaticFallback": "स्वचालित फ़ॉलबैक",
    "models.savePreset": "प्रीसेट सहेजें",
    "models.connectLocalToLoad": "सहेजे गए मॉडल लोड करने के लिए स्थानीय AI Monster से कनेक्ट करें।",
    "swarm.intro": "विशेषज्ञ मॉडल की टीम: समानांतर कार्यान्वयन, टकराव समाधान और स्वतंत्र समीक्षा।",
    "swarm.workspace": "कार्यस्थान",
    "swarm.workspaceHelp": "एजेंट द्वारा फ़ाइल पढ़े जाने तक आपका फ़ोल्डर इसी डिवाइस पर रहता है।",
    "swarm.openWorkspace": "कार्यस्थान खोलें",
    "swarm.emptyWorkspace": "खाली कार्यस्थान",
    "swarm.teamActivity": "टीम गतिविधि",
    "swarm.teamActivityHelp": "हर विशेषज्ञ की लाइव स्थिति और फ़ाइल कार्रवाइयाँ।",
    "swarm.reviews": "स्वतंत्र समीक्षाएँ",
    "swarm.reviewsHelp": "केवल-पढ़ने वाले समीक्षक तैयार समाधान की जाँच करते हैं।",
    "swarm.executionLog": "निष्पादन लॉग",
    "swarm.executionLogHelp": "समन्वयक, कार्यकर्ताओं, मर्ज और समीक्षा की घटनाएँ।",
    "swarm.ready": "जब आप तैयार हों।",
    "swarm.delivery": "डिलीवरी",
    "swarm.newRun": "नया रन",
    "swarm.run": "Swarm चलाएँ",
    "swarm.stop": "रोकें",
    "swarm.routeFallback": "{worker} ने रूट बदला: {from} → {to}",
    "agent.routeFallback": "प्रदाता सीमा; {from} से {to} पर स्विच किया",
    "history.modeAgent": "एजेंट",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "चैट"
  },
  "sv": {
    "models.tabModels": "Modeller",
    "models.tabPresets": "Förinställningar",
    "common.refreshModels": "Uppdatera modeller",
    "common.refreshPresets": "Uppdatera förinställningar",
    "models.customPresets": "Modellförinställningar",
    "models.localConfig": "Lokal konfiguration",
    "models.presetName": "Namn på förinställning",
    "models.presetModels": "Modeller · en per rad",
    "models.automaticFallback": "Automatisk reservväg",
    "models.savePreset": "Spara förinställning",
    "models.connectLocalToLoad": "Anslut till lokala AI Monster för att läsa in sparade modeller.",
    "swarm.intro": "Ett samordnat team av specialiserade modeller: parallellt arbete, konfliktlösning och oberoende granskning.",
    "swarm.workspace": "Arbetsyta",
    "swarm.workspaceHelp": "Din mapp stannar på den här enheten tills en agent läser en fil.",
    "swarm.openWorkspace": "Öppna arbetsyta",
    "swarm.emptyWorkspace": "Tom arbetsyta",
    "swarm.teamActivity": "Teamaktivitet",
    "swarm.teamActivityHelp": "Live-status och filåtgärder för varje specialist.",
    "swarm.reviews": "Oberoende granskningar",
    "swarm.reviewsHelp": "Granskare med läsbehörighet kontrollerar den föreslagna lösningen.",
    "swarm.executionLog": "Körningslogg",
    "swarm.executionLogHelp": "Händelser från samordnare, arbetare, sammanslagning och granskning.",
    "swarm.ready": "Redo när du är.",
    "swarm.delivery": "Leverans",
    "swarm.newRun": "Ny körning",
    "swarm.run": "Kör Swarm",
    "swarm.stop": "Stoppa",
    "swarm.routeFallback": "{worker} bytte rutt: {from} → {to}",
    "agent.routeFallback": "Leverantörsgräns; bytte från {from} till {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chatt"
  },
  "cs": {
    "models.tabModels": "Modely",
    "models.tabPresets": "Předvolby",
    "common.refreshModels": "Obnovit modely",
    "common.refreshPresets": "Obnovit předvolby",
    "models.customPresets": "Předvolby modelů",
    "models.localConfig": "Místní konfigurace",
    "models.presetName": "Název předvolby",
    "models.presetModels": "Modely · jeden na řádek",
    "models.automaticFallback": "Automatické přepnutí",
    "models.savePreset": "Uložit předvolbu",
    "models.connectLocalToLoad": "Připojte místní AI Monster a načtěte uložené modely.",
    "swarm.intro": "Koordinovaný tým specializovaných modelů: paralelní implementace, řešení konfliktů a nezávislá kontrola.",
    "swarm.workspace": "Pracovní prostor",
    "swarm.workspaceHelp": "Složka zůstává v tomto zařízení, dokud agent nepřečte soubor.",
    "swarm.openWorkspace": "Otevřít pracovní prostor",
    "swarm.emptyWorkspace": "Prázdný pracovní prostor",
    "swarm.teamActivity": "Aktivita týmu",
    "swarm.teamActivityHelp": "Živý stav a operace se soubory každého specialisty.",
    "swarm.reviews": "Nezávislé kontroly",
    "swarm.reviewsHelp": "Recenzenti pouze pro čtení kontrolují připravené řešení.",
    "swarm.executionLog": "Protokol spuštění",
    "swarm.executionLogHelp": "Události koordinátora, pracovníků, sloučení a kontroly.",
    "swarm.ready": "Připraveno, až budete chtít.",
    "swarm.delivery": "Výsledek",
    "swarm.newRun": "Nové spuštění",
    "swarm.run": "Spustit Swarm",
    "swarm.stop": "Zastavit",
    "swarm.routeFallback": "{worker} změnil trasu: {from} → {to}",
    "agent.routeFallback": "Limit poskytovatele; přepnuto z {from} na {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "ro": {
    "models.tabModels": "Modele",
    "models.tabPresets": "Presetări",
    "common.refreshModels": "Reîmprospătează modelele",
    "common.refreshPresets": "Reîmprospătează presetările",
    "models.customPresets": "Presetări de modele",
    "models.localConfig": "Configurație locală",
    "models.presetName": "Numele presetării",
    "models.presetModels": "Modele · unul pe linie",
    "models.automaticFallback": "Comutare automată",
    "models.savePreset": "Salvează presetarea",
    "models.connectLocalToLoad": "Conectează AI Monster local pentru a încărca modelele salvate.",
    "swarm.intro": "Echipă coordonată de modele specializate: implementare paralelă, rezolvarea conflictelor și revizuire independentă.",
    "swarm.workspace": "Spațiu de lucru",
    "swarm.workspaceHelp": "Dosarul rămâne pe acest dispozitiv până când agentul citește un fișier.",
    "swarm.openWorkspace": "Deschide spațiul",
    "swarm.emptyWorkspace": "Spațiu gol",
    "swarm.teamActivity": "Activitatea echipei",
    "swarm.teamActivityHelp": "Starea în timp real și operațiunile fiecărui specialist.",
    "swarm.reviews": "Revizuiri independente",
    "swarm.reviewsHelp": "Revizorii cu acces doar la citire verifică soluția pregătită.",
    "swarm.executionLog": "Jurnal de execuție",
    "swarm.executionLogHelp": "Evenimentele coordonatorului, lucrătorilor, îmbinării și revizuirii.",
    "swarm.ready": "Gata când ești pregătit.",
    "swarm.delivery": "Livrare",
    "swarm.newRun": "Rulare nouă",
    "swarm.run": "Rulează Swarm",
    "swarm.stop": "Oprește",
    "swarm.routeFallback": "{worker} a schimbat ruta: {from} → {to}",
    "agent.routeFallback": "Limită de furnizor; comutat de la {from} la {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Chat"
  },
  "vi": {
    "models.tabModels": "Mô hình",
    "models.tabPresets": "Mẫu thiết lập",
    "common.refreshModels": "Làm mới mô hình",
    "common.refreshPresets": "Làm mới mẫu thiết lập",
    "models.customPresets": "Mẫu mô hình",
    "models.localConfig": "Cấu hình cục bộ",
    "models.presetName": "Tên mẫu",
    "models.presetModels": "Mô hình · mỗi dòng một mục",
    "models.automaticFallback": "Tự động chuyển dự phòng",
    "models.savePreset": "Lưu mẫu",
    "models.connectLocalToLoad": "Kết nối AI Monster cục bộ để tải các mô hình đã lưu.",
    "swarm.intro": "Nhóm mô hình chuyên biệt phối hợp: triển khai song song, xử lý xung đột và đánh giá độc lập.",
    "swarm.workspace": "Không gian làm việc",
    "swarm.workspaceHelp": "Thư mục của bạn vẫn trên thiết bị này cho đến khi tác nhân đọc tệp.",
    "swarm.openWorkspace": "Mở không gian",
    "swarm.emptyWorkspace": "Không gian trống",
    "swarm.teamActivity": "Hoạt động nhóm",
    "swarm.teamActivityHelp": "Trạng thái trực tiếp và thao tác tệp của từng chuyên gia.",
    "swarm.reviews": "Đánh giá độc lập",
    "swarm.reviewsHelp": "Người đánh giá chỉ đọc kiểm tra giải pháp đã chuẩn bị.",
    "swarm.executionLog": "Nhật ký thực thi",
    "swarm.executionLogHelp": "Sự kiện của điều phối viên, tác nhân, hợp nhất và đánh giá.",
    "swarm.ready": "Sẵn sàng khi bạn bắt đầu.",
    "swarm.delivery": "Bàn giao",
    "swarm.newRun": "Lượt chạy mới",
    "swarm.run": "Chạy Swarm",
    "swarm.stop": "Dừng",
    "swarm.routeFallback": "{worker} đã đổi tuyến: {from} → {to}",
    "agent.routeFallback": "Đã chạm giới hạn nhà cung cấp; chuyển từ {from} sang {to}",
    "history.modeAgent": "Agent",
    "history.modeSwarm": "Swarm",
    "history.modeChat": "Trò chuyện"
  }
};
  for (const [code, entries] of Object.entries(extraModelTranslations)) {
    translations[code] = { ...(translations[code] || {}), ...entries };
  }
  const extraUiTranslations = {
  "en": {
    "swarm.teamSize": "Team size",
    "swarm.parallelAtOnce": "Parallel at once",
    "swarm.auditCycles": "Audit cycles",
    "swarm.workerLayout": "Worker layout",
    "swarm.reviewLayout": "Review layout",
    "swarm.automatic": "Automatic",
    "swarm.columns1": "1 column",
    "swarm.columns2": "2 columns",
    "swarm.columns3": "3 columns",
    "swarm.columns4": "4 columns",
    "swarm.routeInfo": "Connect a model provider to begin.",
    "swarm.taskHelp": "One task for the coordinator. It will split the goal into independent workstreams.",
    "swarm.taskPlaceholder": "Describe the outcome, constraints and acceptance criteria…",
    "swarm.enterToRun": "Enter to run · Shift+Enter for a new line",
    "swarm.pipelinePlan": "Plan",
    "swarm.pipelineBuild": "Build",
    "swarm.pipelineMerge": "Merge",
    "swarm.pipelineReview": "Review",
    "swarm.pipelineDeliver": "Deliver",
    "swarm.pipelineArchitect": "Architect",
    "swarm.pipelineWorkers": "Workers",
    "swarm.pipelineIntegration": "Integration",
    "swarm.pipelineAudit": "Audit",
    "swarm.pipelineApprove": "Approve"
  },
  "ru": {
    "swarm.teamSize": "Размер команды",
    "swarm.parallelAtOnce": "Параллельные задачи",
    "swarm.auditCycles": "Циклы аудита",
    "swarm.workerLayout": "Расположение исполнителей",
    "swarm.reviewLayout": "Расположение проверок",
    "swarm.automatic": "Автоматически",
    "swarm.columns1": "1 колонка",
    "swarm.columns2": "2 колонки",
    "swarm.columns3": "3 колонки",
    "swarm.columns4": "4 колонки",
    "swarm.routeInfo": "Для начала подключите провайдера моделей.",
    "swarm.taskHelp": "Одна задача для координатора. Он разделит её на независимые направления работы.",
    "swarm.taskPlaceholder": "Опишите результат, ограничения и критерии приёмки…",
    "swarm.enterToRun": "Enter — запуск · Shift+Enter — новая строка",
    "swarm.pipelinePlan": "План",
    "swarm.pipelineBuild": "Сборка",
    "swarm.pipelineMerge": "Объединение",
    "swarm.pipelineReview": "Проверка",
    "swarm.pipelineDeliver": "Результат",
    "swarm.pipelineArchitect": "Архитектор",
    "swarm.pipelineWorkers": "Исполнители",
    "swarm.pipelineIntegration": "Интеграция",
    "swarm.pipelineAudit": "Аудит",
    "swarm.pipelineApprove": "Подтверждение"
  },
  "fr": {
    "swarm.teamSize": "Taille de l’équipe",
    "swarm.parallelAtOnce": "Exécutions parallèles",
    "swarm.auditCycles": "Cycles d’audit",
    "swarm.workerLayout": "Disposition des agents",
    "swarm.reviewLayout": "Disposition des revues",
    "swarm.automatic": "Automatique",
    "swarm.columns1": "1 colonne",
    "swarm.columns2": "2 colonnes",
    "swarm.columns3": "3 colonnes",
    "swarm.columns4": "4 colonnes",
    "swarm.routeInfo": "Connectez un fournisseur de modèles pour commencer.",
    "swarm.taskHelp": "Une tâche pour le coordinateur. Il la divisera en flux de travail indépendants.",
    "swarm.taskPlaceholder": "Décrivez le résultat, les contraintes et les critères d’acceptation…",
    "swarm.enterToRun": "Entrée pour lancer · Maj+Entrée pour une nouvelle ligne",
    "swarm.pipelinePlan": "Planifier",
    "swarm.pipelineBuild": "Construire",
    "swarm.pipelineMerge": "Fusionner",
    "swarm.pipelineReview": "Réviser",
    "swarm.pipelineDeliver": "Livrer",
    "swarm.pipelineArchitect": "Architecte",
    "swarm.pipelineWorkers": "Agents",
    "swarm.pipelineIntegration": "Intégration",
    "swarm.pipelineAudit": "Audit",
    "swarm.pipelineApprove": "Approuver"
  },
  "de": {
    "swarm.teamSize": "Teamgröße",
    "swarm.parallelAtOnce": "Parallel gleichzeitig",
    "swarm.auditCycles": "Auditzyklen",
    "swarm.workerLayout": "Agentenlayout",
    "swarm.reviewLayout": "Prüfungslayout",
    "swarm.automatic": "Automatisch",
    "swarm.columns1": "1 Spalte",
    "swarm.columns2": "2 Spalten",
    "swarm.columns3": "3 Spalten",
    "swarm.columns4": "4 Spalten",
    "swarm.routeInfo": "Verbinde einen Modellanbieter, um zu beginnen.",
    "swarm.taskHelp": "Eine Aufgabe für den Koordinator. Er teilt das Ziel in unabhängige Arbeitsbereiche auf.",
    "swarm.taskPlaceholder": "Beschreibe Ergebnis, Einschränkungen und Abnahmekriterien…",
    "swarm.enterToRun": "Eingabe zum Starten · Umschalt+Eingabe für neue Zeile",
    "swarm.pipelinePlan": "Planen",
    "swarm.pipelineBuild": "Erstellen",
    "swarm.pipelineMerge": "Zusammenführen",
    "swarm.pipelineReview": "Prüfen",
    "swarm.pipelineDeliver": "Liefern",
    "swarm.pipelineArchitect": "Architekt",
    "swarm.pipelineWorkers": "Agenten",
    "swarm.pipelineIntegration": "Integration",
    "swarm.pipelineAudit": "Audit",
    "swarm.pipelineApprove": "Freigeben"
  },
  "es": {
    "swarm.teamSize": "Tamaño del equipo",
    "swarm.parallelAtOnce": "En paralelo",
    "swarm.auditCycles": "Ciclos de auditoría",
    "swarm.workerLayout": "Diseño de trabajadores",
    "swarm.reviewLayout": "Diseño de revisiones",
    "swarm.automatic": "Automático",
    "swarm.columns1": "1 columna",
    "swarm.columns2": "2 columnas",
    "swarm.columns3": "3 columnas",
    "swarm.columns4": "4 columnas",
    "swarm.routeInfo": "Conecta un proveedor de modelos para empezar.",
    "swarm.taskHelp": "Una tarea para el coordinador. Dividirá el objetivo en flujos de trabajo independientes.",
    "swarm.taskPlaceholder": "Describe el resultado, las restricciones y los criterios de aceptación…",
    "swarm.enterToRun": "Enter para ejecutar · Mayús+Enter para una nueva línea",
    "swarm.pipelinePlan": "Planificar",
    "swarm.pipelineBuild": "Crear",
    "swarm.pipelineMerge": "Combinar",
    "swarm.pipelineReview": "Revisar",
    "swarm.pipelineDeliver": "Entregar",
    "swarm.pipelineArchitect": "Arquitecto",
    "swarm.pipelineWorkers": "Trabajadores",
    "swarm.pipelineIntegration": "Integración",
    "swarm.pipelineAudit": "Auditoría",
    "swarm.pipelineApprove": "Aprobar"
  },
  "pt-BR": {
    "swarm.teamSize": "Tamanho da equipe",
    "swarm.parallelAtOnce": "Em paralelo",
    "swarm.auditCycles": "Ciclos de auditoria",
    "swarm.workerLayout": "Layout dos trabalhadores",
    "swarm.reviewLayout": "Layout das revisões",
    "swarm.automatic": "Automático",
    "swarm.columns1": "1 coluna",
    "swarm.columns2": "2 colunas",
    "swarm.columns3": "3 colunas",
    "swarm.columns4": "4 colunas",
    "swarm.routeInfo": "Conecte um provedor de modelos para começar.",
    "swarm.taskHelp": "Uma tarefa para o coordenador. Ele dividirá o objetivo em frentes de trabalho independentes.",
    "swarm.taskPlaceholder": "Descreva o resultado, as restrições e os critérios de aceitação…",
    "swarm.enterToRun": "Enter para executar · Shift+Enter para nova linha",
    "swarm.pipelinePlan": "Planejar",
    "swarm.pipelineBuild": "Construir",
    "swarm.pipelineMerge": "Mesclar",
    "swarm.pipelineReview": "Revisar",
    "swarm.pipelineDeliver": "Entregar",
    "swarm.pipelineArchitect": "Arquiteto",
    "swarm.pipelineWorkers": "Trabalhadores",
    "swarm.pipelineIntegration": "Integração",
    "swarm.pipelineAudit": "Auditoria",
    "swarm.pipelineApprove": "Aprovar"
  },
  "it": {
    "swarm.teamSize": "Dimensione del team",
    "swarm.parallelAtOnce": "In parallelo",
    "swarm.auditCycles": "Cicli di audit",
    "swarm.workerLayout": "Layout degli agenti",
    "swarm.reviewLayout": "Layout delle revisioni",
    "swarm.automatic": "Automatico",
    "swarm.columns1": "1 colonna",
    "swarm.columns2": "2 colonne",
    "swarm.columns3": "3 colonne",
    "swarm.columns4": "4 colonne",
    "swarm.routeInfo": "Collega un provider di modelli per iniziare.",
    "swarm.taskHelp": "Un'attività per il coordinatore. Dividerà l'obiettivo in flussi di lavoro indipendenti.",
    "swarm.taskPlaceholder": "Descrivi il risultato, i vincoli e i criteri di accettazione…",
    "swarm.enterToRun": "Invio per eseguire · Maiusc+Invio per una nuova riga",
    "swarm.pipelinePlan": "Pianifica",
    "swarm.pipelineBuild": "Crea",
    "swarm.pipelineMerge": "Unisci",
    "swarm.pipelineReview": "Revisiona",
    "swarm.pipelineDeliver": "Consegna",
    "swarm.pipelineArchitect": "Architetto",
    "swarm.pipelineWorkers": "Agenti",
    "swarm.pipelineIntegration": "Integrazione",
    "swarm.pipelineAudit": "Audit",
    "swarm.pipelineApprove": "Approva"
  },
  "nl": {
    "swarm.teamSize": "Teamgrootte",
    "swarm.parallelAtOnce": "Parallel tegelijk",
    "swarm.auditCycles": "Auditcycli",
    "swarm.workerLayout": "Agentindeling",
    "swarm.reviewLayout": "Reviewindeling",
    "swarm.automatic": "Automatisch",
    "swarm.columns1": "1 kolom",
    "swarm.columns2": "2 kolommen",
    "swarm.columns3": "3 kolommen",
    "swarm.columns4": "4 kolommen",
    "swarm.routeInfo": "Verbind een modelprovider om te beginnen.",
    "swarm.taskHelp": "Eén taak voor de coördinator. Deze splitst het doel op in onafhankelijke werkstromen.",
    "swarm.taskPlaceholder": "Beschrijf het resultaat, de beperkingen en de acceptatiecriteria…",
    "swarm.enterToRun": "Enter om uit te voeren · Shift+Enter voor een nieuwe regel",
    "swarm.pipelinePlan": "Plannen",
    "swarm.pipelineBuild": "Bouwen",
    "swarm.pipelineMerge": "Samenvoegen",
    "swarm.pipelineReview": "Beoordelen",
    "swarm.pipelineDeliver": "Opleveren",
    "swarm.pipelineArchitect": "Architect",
    "swarm.pipelineWorkers": "Medewerkers",
    "swarm.pipelineIntegration": "Integratie",
    "swarm.pipelineAudit": "Audit",
    "swarm.pipelineApprove": "Goedkeuren"
  },
  "pl": {
    "swarm.teamSize": "Wielkość zespołu",
    "swarm.parallelAtOnce": "Równolegle",
    "swarm.auditCycles": "Cykle audytu",
    "swarm.workerLayout": "Układ agentów",
    "swarm.reviewLayout": "Układ przeglądów",
    "swarm.automatic": "Automatycznie",
    "swarm.columns1": "1 kolumna",
    "swarm.columns2": "2 kolumny",
    "swarm.columns3": "3 kolumny",
    "swarm.columns4": "4 kolumny",
    "swarm.routeInfo": "Połącz dostawcę modeli, aby rozpocząć.",
    "swarm.taskHelp": "Jedno zadanie dla koordynatora. Podzieli cel na niezależne obszary pracy.",
    "swarm.taskPlaceholder": "Opisz wynik, ograniczenia i kryteria akceptacji…",
    "swarm.enterToRun": "Enter, aby uruchomić · Shift+Enter, aby przejść do nowej linii",
    "swarm.pipelinePlan": "Plan",
    "swarm.pipelineBuild": "Budowanie",
    "swarm.pipelineMerge": "Scalanie",
    "swarm.pipelineReview": "Przegląd",
    "swarm.pipelineDeliver": "Dostarczenie",
    "swarm.pipelineArchitect": "Architekt",
    "swarm.pipelineWorkers": "Agenci",
    "swarm.pipelineIntegration": "Integracja",
    "swarm.pipelineAudit": "Audyt",
    "swarm.pipelineApprove": "Zatwierdź"
  },
  "uk": {
    "swarm.teamSize": "Розмір команди",
    "swarm.parallelAtOnce": "Паралельно",
    "swarm.auditCycles": "Цикли аудиту",
    "swarm.workerLayout": "Розташування виконавців",
    "swarm.reviewLayout": "Розташування перевірок",
    "swarm.automatic": "Автоматично",
    "swarm.columns1": "1 колонка",
    "swarm.columns2": "2 колонки",
    "swarm.columns3": "3 колонки",
    "swarm.columns4": "4 колонки",
    "swarm.routeInfo": "Підключіть провайдера моделей, щоб почати.",
    "swarm.taskHelp": "Одне завдання для координатора. Він розділить мету на незалежні напрямки роботи.",
    "swarm.taskPlaceholder": "Опишіть результат, обмеження та критерії приймання…",
    "swarm.enterToRun": "Enter — запуск · Shift+Enter — новий рядок",
    "swarm.pipelinePlan": "План",
    "swarm.pipelineBuild": "Розробка",
    "swarm.pipelineMerge": "Об’єднання",
    "swarm.pipelineReview": "Перевірка",
    "swarm.pipelineDeliver": "Результат",
    "swarm.pipelineArchitect": "Архітектор",
    "swarm.pipelineWorkers": "Виконавці",
    "swarm.pipelineIntegration": "Інтеграція",
    "swarm.pipelineAudit": "Аудит",
    "swarm.pipelineApprove": "Підтвердити"
  },
  "tr": {
    "swarm.teamSize": "Ekip boyutu",
    "swarm.parallelAtOnce": "Aynı anda paralel",
    "swarm.auditCycles": "Denetim turları",
    "swarm.workerLayout": "Çalışan düzeni",
    "swarm.reviewLayout": "İnceleme düzeni",
    "swarm.automatic": "Otomatik",
    "swarm.columns1": "1 sütun",
    "swarm.columns2": "2 sütun",
    "swarm.columns3": "3 sütun",
    "swarm.columns4": "4 sütun",
    "swarm.routeInfo": "Başlamak için bir model sağlayıcısı bağlayın.",
    "swarm.taskHelp": "Koordinatör için tek görev. Hedefi bağımsız iş akışlarına böler.",
    "swarm.taskPlaceholder": "Sonucu, kısıtlamaları ve kabul ölçütlerini açıklayın…",
    "swarm.enterToRun": "Çalıştırmak için Enter · yeni satır için Shift+Enter",
    "swarm.pipelinePlan": "Planla",
    "swarm.pipelineBuild": "Oluştur",
    "swarm.pipelineMerge": "Birleştir",
    "swarm.pipelineReview": "İncele",
    "swarm.pipelineDeliver": "Teslim et",
    "swarm.pipelineArchitect": "Mimar",
    "swarm.pipelineWorkers": "Çalışanlar",
    "swarm.pipelineIntegration": "Entegrasyon",
    "swarm.pipelineAudit": "Denetim",
    "swarm.pipelineApprove": "Onayla"
  },
  "ja": {
    "swarm.teamSize": "チーム規模",
    "swarm.parallelAtOnce": "同時並列数",
    "swarm.auditCycles": "監査サイクル",
    "swarm.workerLayout": "ワーカーのレイアウト",
    "swarm.reviewLayout": "レビューのレイアウト",
    "swarm.automatic": "自動",
    "swarm.columns1": "1 列",
    "swarm.columns2": "2 列",
    "swarm.columns3": "3 列",
    "swarm.columns4": "4 列",
    "swarm.routeInfo": "開始するにはモデルプロバイダーに接続してください。",
    "swarm.taskHelp": "コーディネーターへの 1 つのタスクです。目標を独立した作業に分割します。",
    "swarm.taskPlaceholder": "成果、制約、受け入れ基準を記述してください…",
    "swarm.enterToRun": "Enter で実行 · Shift+Enter で改行",
    "swarm.pipelinePlan": "計画",
    "swarm.pipelineBuild": "構築",
    "swarm.pipelineMerge": "統合",
    "swarm.pipelineReview": "レビュー",
    "swarm.pipelineDeliver": "成果物",
    "swarm.pipelineArchitect": "アーキテクト",
    "swarm.pipelineWorkers": "ワーカー",
    "swarm.pipelineIntegration": "統合担当",
    "swarm.pipelineAudit": "監査",
    "swarm.pipelineApprove": "承認"
  },
  "zh-CN": {
    "swarm.teamSize": "团队规模",
    "swarm.parallelAtOnce": "同时并行",
    "swarm.auditCycles": "审计轮数",
    "swarm.workerLayout": "工作者布局",
    "swarm.reviewLayout": "审查布局",
    "swarm.automatic": "自动",
    "swarm.columns1": "1 列",
    "swarm.columns2": "2 列",
    "swarm.columns3": "3 列",
    "swarm.columns4": "4 列",
    "swarm.routeInfo": "连接模型提供商后即可开始。",
    "swarm.taskHelp": "协调器的一项任务；它会将目标拆分为独立工作流。",
    "swarm.taskPlaceholder": "描述预期结果、限制条件和验收标准…",
    "swarm.enterToRun": "按 Enter 运行 · Shift+Enter 换行",
    "swarm.pipelinePlan": "计划",
    "swarm.pipelineBuild": "构建",
    "swarm.pipelineMerge": "合并",
    "swarm.pipelineReview": "审查",
    "swarm.pipelineDeliver": "交付",
    "swarm.pipelineArchitect": "架构师",
    "swarm.pipelineWorkers": "工作者",
    "swarm.pipelineIntegration": "集成",
    "swarm.pipelineAudit": "审计",
    "swarm.pipelineApprove": "批准"
  },
  "ko": {
    "swarm.teamSize": "팀 규모",
    "swarm.parallelAtOnce": "동시 병렬 작업",
    "swarm.auditCycles": "감사 라운드",
    "swarm.workerLayout": "작업자 레이아웃",
    "swarm.reviewLayout": "검토 레이아웃",
    "swarm.automatic": "자동",
    "swarm.columns1": "1열",
    "swarm.columns2": "2열",
    "swarm.columns3": "3열",
    "swarm.columns4": "4열",
    "swarm.routeInfo": "시작하려면 모델 제공자를 연결하세요.",
    "swarm.taskHelp": "코디네이터의 단일 작업입니다. 목표를 독립적인 작업 흐름으로 나눕니다.",
    "swarm.taskPlaceholder": "결과, 제약 조건 및 승인 기준을 설명하세요…",
    "swarm.enterToRun": "Enter 실행 · Shift+Enter 줄 바꿈",
    "swarm.pipelinePlan": "계획",
    "swarm.pipelineBuild": "구현",
    "swarm.pipelineMerge": "병합",
    "swarm.pipelineReview": "검토",
    "swarm.pipelineDeliver": "전달",
    "swarm.pipelineArchitect": "설계자",
    "swarm.pipelineWorkers": "작업자",
    "swarm.pipelineIntegration": "통합",
    "swarm.pipelineAudit": "감사",
    "swarm.pipelineApprove": "승인"
  },
  "ar": {
    "swarm.teamSize": "حجم الفريق",
    "swarm.parallelAtOnce": "بالتوازي",
    "swarm.auditCycles": "دورات التدقيق",
    "swarm.workerLayout": "تخطيط الوكلاء",
    "swarm.reviewLayout": "تخطيط المراجعة",
    "swarm.automatic": "تلقائي",
    "swarm.columns1": "عمود واحد",
    "swarm.columns2": "عمودان",
    "swarm.columns3": "3 أعمدة",
    "swarm.columns4": "4 أعمدة",
    "swarm.routeInfo": "اتصل بمزود نماذج للبدء.",
    "swarm.taskHelp": "مهمة واحدة للمنسق. سيقسم الهدف إلى مسارات عمل مستقلة.",
    "swarm.taskPlaceholder": "صف النتيجة والقيود ومعايير القبول…",
    "swarm.enterToRun": "Enter للتشغيل · Shift+Enter لسطر جديد",
    "swarm.pipelinePlan": "التخطيط",
    "swarm.pipelineBuild": "البناء",
    "swarm.pipelineMerge": "الدمج",
    "swarm.pipelineReview": "المراجعة",
    "swarm.pipelineDeliver": "التسليم",
    "swarm.pipelineArchitect": "المهندس المعماري",
    "swarm.pipelineWorkers": "العاملون",
    "swarm.pipelineIntegration": "التكامل",
    "swarm.pipelineAudit": "التدقيق",
    "swarm.pipelineApprove": "الموافقة"
  },
  "hi": {
    "swarm.teamSize": "टीम का आकार",
    "swarm.parallelAtOnce": "एक साथ समानांतर",
    "swarm.auditCycles": "ऑडिट चक्र",
    "swarm.workerLayout": "वर्कर लेआउट",
    "swarm.reviewLayout": "समीक्षा लेआउट",
    "swarm.automatic": "स्वचालित",
    "swarm.columns1": "1 कॉलम",
    "swarm.columns2": "2 कॉलम",
    "swarm.columns3": "3 कॉलम",
    "swarm.columns4": "4 कॉलम",
    "swarm.routeInfo": "शुरू करने के लिए मॉडल प्रदाता कनेक्ट करें।",
    "swarm.taskHelp": "समन्वयक के लिए एक कार्य। यह लक्ष्य को स्वतंत्र कार्यधाराओं में बाँटेगा।",
    "swarm.taskPlaceholder": "परिणाम, सीमाएँ और स्वीकृति मानदंड बताएँ…",
    "swarm.enterToRun": "चलाने के लिए Enter · नई पंक्ति के लिए Shift+Enter",
    "swarm.pipelinePlan": "योजना",
    "swarm.pipelineBuild": "निर्माण",
    "swarm.pipelineMerge": "मर्ज",
    "swarm.pipelineReview": "समीक्षा",
    "swarm.pipelineDeliver": "डिलीवर",
    "swarm.pipelineArchitect": "आर्किटेक्ट",
    "swarm.pipelineWorkers": "वर्कर",
    "swarm.pipelineIntegration": "एकीकरण",
    "swarm.pipelineAudit": "ऑडिट",
    "swarm.pipelineApprove": "स्वीकृत करें"
  },
  "sv": {
    "swarm.teamSize": "Teamstorlek",
    "swarm.parallelAtOnce": "Parallellt samtidigt",
    "swarm.auditCycles": "Granskningscykler",
    "swarm.workerLayout": "Arbetarlayout",
    "swarm.reviewLayout": "Granskningslayout",
    "swarm.automatic": "Automatisk",
    "swarm.columns1": "1 kolumn",
    "swarm.columns2": "2 kolumner",
    "swarm.columns3": "3 kolumner",
    "swarm.columns4": "4 kolumner",
    "swarm.routeInfo": "Anslut en modellleverantör för att börja.",
    "swarm.taskHelp": "En uppgift för samordnaren. Den delas upp i oberoende arbetsflöden.",
    "swarm.taskPlaceholder": "Beskriv resultatet, begränsningarna och acceptanskriterierna…",
    "swarm.enterToRun": "Enter för att köra · Skift+Enter för ny rad",
    "swarm.pipelinePlan": "Planera",
    "swarm.pipelineBuild": "Bygg",
    "swarm.pipelineMerge": "Slå ihop",
    "swarm.pipelineReview": "Granska",
    "swarm.pipelineDeliver": "Leverera",
    "swarm.pipelineArchitect": "Arkitekt",
    "swarm.pipelineWorkers": "Arbetare",
    "swarm.pipelineIntegration": "Integration",
    "swarm.pipelineAudit": "Granskning",
    "swarm.pipelineApprove": "Godkänn"
  },
  "cs": {
    "swarm.teamSize": "Velikost týmu",
    "swarm.parallelAtOnce": "Souběžně",
    "swarm.auditCycles": "Cyklů auditu",
    "swarm.workerLayout": "Rozložení pracovníků",
    "swarm.reviewLayout": "Rozložení kontrol",
    "swarm.automatic": "Automaticky",
    "swarm.columns1": "1 sloupec",
    "swarm.columns2": "2 sloupce",
    "swarm.columns3": "3 sloupce",
    "swarm.columns4": "4 sloupce",
    "swarm.routeInfo": "Začněte připojením poskytovatele modelu.",
    "swarm.taskHelp": "Jeden úkol pro koordinátora. Rozdělí cíl na nezávislé pracovní proudy.",
    "swarm.taskPlaceholder": "Popište výsledek, omezení a kritéria přijetí…",
    "swarm.enterToRun": "Enter spustí · Shift+Enter vloží nový řádek",
    "swarm.pipelinePlan": "Plán",
    "swarm.pipelineBuild": "Vytváření",
    "swarm.pipelineMerge": "Sloučení",
    "swarm.pipelineReview": "Kontrola",
    "swarm.pipelineDeliver": "Předání",
    "swarm.pipelineArchitect": "Architekt",
    "swarm.pipelineWorkers": "Pracovníci",
    "swarm.pipelineIntegration": "Integrace",
    "swarm.pipelineAudit": "Audit",
    "swarm.pipelineApprove": "Schválit"
  },
  "ro": {
    "swarm.teamSize": "Dimensiunea echipei",
    "swarm.parallelAtOnce": "În paralel",
    "swarm.auditCycles": "Cicluri de audit",
    "swarm.workerLayout": "Aspectul agenților",
    "swarm.reviewLayout": "Aspectul revizuirii",
    "swarm.automatic": "Automat",
    "swarm.columns1": "1 coloană",
    "swarm.columns2": "2 coloane",
    "swarm.columns3": "3 coloane",
    "swarm.columns4": "4 coloane",
    "swarm.routeInfo": "Conectează un furnizor de modele pentru a începe.",
    "swarm.taskHelp": "O sarcină pentru coordonator. Va împărți obiectivul în fluxuri de lucru independente.",
    "swarm.taskPlaceholder": "Descrie rezultatul, restricțiile și criteriile de acceptare…",
    "swarm.enterToRun": "Enter pentru rulare · Shift+Enter pentru rând nou",
    "swarm.pipelinePlan": "Planificare",
    "swarm.pipelineBuild": "Construire",
    "swarm.pipelineMerge": "Îmbinare",
    "swarm.pipelineReview": "Revizuire",
    "swarm.pipelineDeliver": "Livrare",
    "swarm.pipelineArchitect": "Arhitect",
    "swarm.pipelineWorkers": "Lucrători",
    "swarm.pipelineIntegration": "Integrare",
    "swarm.pipelineAudit": "Audit",
    "swarm.pipelineApprove": "Aprobă"
  },
  "vi": {
    "swarm.teamSize": "Quy mô nhóm",
    "swarm.parallelAtOnce": "Chạy song song",
    "swarm.auditCycles": "Số vòng kiểm tra",
    "swarm.workerLayout": "Bố cục tác nhân",
    "swarm.reviewLayout": "Bố cục đánh giá",
    "swarm.automatic": "Tự động",
    "swarm.columns1": "1 cột",
    "swarm.columns2": "2 cột",
    "swarm.columns3": "3 cột",
    "swarm.columns4": "4 cột",
    "swarm.routeInfo": "Kết nối nhà cung cấp mô hình để bắt đầu.",
    "swarm.taskHelp": "Một nhiệm vụ cho điều phối viên. Mục tiêu sẽ được chia thành các luồng công việc độc lập.",
    "swarm.taskPlaceholder": "Mô tả kết quả, ràng buộc và tiêu chí nghiệm thu…",
    "swarm.enterToRun": "Enter để chạy · Shift+Enter để xuống dòng",
    "swarm.pipelinePlan": "Lập kế hoạch",
    "swarm.pipelineBuild": "Xây dựng",
    "swarm.pipelineMerge": "Hợp nhất",
    "swarm.pipelineReview": "Đánh giá",
    "swarm.pipelineDeliver": "Bàn giao",
    "swarm.pipelineArchitect": "Kiến trúc sư",
    "swarm.pipelineWorkers": "Tác nhân",
    "swarm.pipelineIntegration": "Tích hợp",
    "swarm.pipelineAudit": "Kiểm toán",
    "swarm.pipelineApprove": "Phê duyệt"
  }
};
  for (const [code, entries] of Object.entries(extraUiTranslations)) {
    translations[code] = { ...(translations[code] || {}), ...entries };
  }
  const swarmTaskTitleTranslations = {
  "en": {
    "swarm.taskTitle": "What should the team accomplish?"
  },
  "ru": {
    "swarm.taskTitle": "Какую задачу должна выполнить команда?"
  },
  "fr": {
    "swarm.taskTitle": "Que doit accomplir l’équipe ?"
  },
  "de": {
    "swarm.taskTitle": "Was soll das Team erreichen?"
  },
  "es": {
    "swarm.taskTitle": "¿Qué debe lograr el equipo?"
  },
  "pt-BR": {
    "swarm.taskTitle": "O que a equipe deve realizar?"
  },
  "it": {
    "swarm.taskTitle": "Cosa deve realizzare il team?"
  },
  "nl": {
    "swarm.taskTitle": "Wat moet het team bereiken?"
  },
  "pl": {
    "swarm.taskTitle": "Co ma osiągnąć zespół?"
  },
  "uk": {
    "swarm.taskTitle": "Яке завдання має виконати команда?"
  },
  "tr": {
    "swarm.taskTitle": "Ekip neyi başarmalı?"
  },
  "ja": {
    "swarm.taskTitle": "チームは何を達成しますか？"
  },
  "zh-CN": {
    "swarm.taskTitle": "团队需要完成什么？"
  },
  "ko": {
    "swarm.taskTitle": "팀이 무엇을 달성해야 하나요?"
  },
  "ar": {
    "swarm.taskTitle": "ما الذي ينبغي للفريق إنجازه؟"
  },
  "hi": {
    "swarm.taskTitle": "टीम को क्या हासिल करना चाहिए?"
  },
  "sv": {
    "swarm.taskTitle": "Vad ska teamet åstadkomma?"
  },
  "cs": {
    "swarm.taskTitle": "Čeho má tým dosáhnout?"
  },
  "ro": {
    "swarm.taskTitle": "Ce ar trebui să realizeze echipa?"
  },
  "vi": {
    "swarm.taskTitle": "Nhóm cần hoàn thành điều gì?"
  }
};
  for (const [code, entries] of Object.entries(swarmTaskTitleTranslations)) {
    translations[code] = { ...(translations[code] || {}), ...entries };
  }
  const t = (key, values = {}) => {
    let value = (translations[locale] && translations[locale][key]) || en[key] || key;
    for (const [name, replacement] of Object.entries(values || {})) value = value.replaceAll("{" + name + "}", String(replacement));
    return value;
  };
  function apply(root = document) {
    const targets=selector=>{
      const nodes=root?.querySelectorAll?Array.from(root.querySelectorAll(selector)):[];
      if(root?.matches?.(selector))nodes.unshift(root);
      return nodes;
    };
    targets("[data-i18n]").forEach(node=>{
      const isDark=document.documentElement.dataset.theme?document.documentElement.dataset.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches;
      const value=node.id==="themeLabel"?t(isDark?"menu.themeLight":"menu.themeDark"):t(node.dataset.i18n);
      if(node.dataset.i18nAttr){if(node.getAttribute(node.dataset.i18nAttr)!==value)node.setAttribute(node.dataset.i18nAttr,value);}
      else if(node.textContent!==value)node.textContent=value;
    });
    targets("[data-i18n-placeholder]").forEach(node=>{const value=t(node.dataset.i18nPlaceholder);if(node.placeholder!==value)node.placeholder=value;});
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    const current=document.getElementById("languageCurrent");if(current)current.textContent=byCode.get(locale)||"English";
    document.querySelectorAll("[data-language]").forEach(button=>{
      const active=button.dataset.language===locale;button.classList.toggle("on",active);button.setAttribute("aria-pressed",String(active));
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
    function syncLocale(reason) {
      let next = locale;
      try {
        const saved = localStorage.getItem(STORAGE);
        if (saved) next = normalize(saved);
      } catch { /* keep the in-memory locale when storage is unavailable */ }
      const changed = next !== locale;
      locale = next;
      apply();
      // Dynamic views (Activity, provider rows and model menus) must be rebuilt too.
      window.dispatchEvent(new CustomEvent("aimonster:language-change", {
        detail: { language: locale, external: changed, reason }
      }));
    }
    window.addEventListener("free-monster:navigate", () => syncLocale("navigation"));
    window.addEventListener("storage", event => {
      if (event.key !== STORAGE) return;
      const next = normalize(event.newValue || navigator.language);
      const changed = next !== locale;
      locale = next;
      apply();
      if (changed) window.dispatchEvent(new CustomEvent("aimonster:language-change", {
        detail: { language: locale, external: true, reason: "storage" }
      }));
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) syncLocale("visibility");
    });
    if(window.MutationObserver){
      const observer=new MutationObserver(records=>{
        for(const record of records)for(const added of record.addedNodes)if(added.nodeType===1)apply(added);
      });
      observer.observe(document.documentElement,{childList:true,subtree:true});
    }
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