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