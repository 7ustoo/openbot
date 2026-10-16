  // The same text for the connection of a joined server. {host} is the server name, such as Studio.
  "connector.github.descriptionHost":
    "{host} sunucusundaki her ajan GitHub depolarınızı, sorunlarınızı (issues), çekme isteklerinizi (pull requests), gh ve git araçlarını kullanabilir.",
  "connector.github.connectedSummaryHost": {
    one: "{count} depo · {host} sunucusundaki her ajan",
    other: "{count} depo · {host} sunucusundaki her ajan",
  },
  "connector.github.disconnectConfirmDescriptionHost":
    "Bağlantıyı kesmek @{login} oturumunu {host} sunucusundan kaldırır.",
  "connector.github.disconnectEffectKeptHost": "Sohbetler, dosyalar ve ajan hafızası {host} sunucusunda kalır.",
  "connector.hub.onHost": "{host} üzerinde",
  "connector.hub.localOnly": "Yalnızca kendi bilgisayarınız",
  "connector.slack.disconnectDescriptionHost":
    "OpenBot {workspace} içinde yanıt vermeyi durdurur ve Slack token'ını {host} üzerinden kaldırır.",
  "connector.slack.removeEffectDeleted": "Slack Düzenleyicisi ve konuşmaları OpenBot'tan silinir.",

  // Sunucu ayarları > Bağlayıcılar > Discord: bir Discord sunucusu tek OpenBot botunu ekler ve Discord
  // Düzenleyicisi ajanı her isteği alır, ekibe sorar ve yanıtlar. Her zaman "Discord sunucusu" yazın.
  "connector.discord.title": "Discord",
  "connector.discord.description":
    "Kullanıcılar bir Discord sunucusunun kanalında @OpenBot'tan bahseder. Discord Düzenleyicisi doğru ajana sorar ve yanıtlar.",
  "connector.discord.statusNotSetUp": "Ayarlanmadı",
  "connector.discord.statusConnected": "Bağlandı",
  // {workspace} Discord sunucusunun adıdır.
  "connector.discord.summaryConnected": "{workspace} · Discord Düzenleyicisi yanıtlıyor",
  "connector.discord.attentionTitle": {
    one: "{count} Discord sunucusunun ilgilenilmesi gerekiyor",
    other: "{count} Discord sunucusunun ilgilenilmesi gerekiyor",
  },
  "connector.discord.connect": "Discord'a Bağlan",
  "connector.discord.addAgent": "Ajan ekle",
  "connector.discord.actionFailed": "Discord değişikliği kabul etmedi",
  "connector.discord.workspaceTitle": "Discord sunucusu",
  "connector.discord.workspaceDescription":
    "Bir kanalda @OpenBot'tan bahsedin. Devam etmek için OpenBot'a yanıt verin.",
  "connector.discord.disconnectWorkspace": "Bağlantıyı Kes",
  "connector.discord.missingScopes":
    "OpenBot Discord'da şu izinlere sahip değil: {scopes}. Discord sunucusu bağlantısını kesin, ardından tekrar bağlayın.",
  "connector.discord.retryAt": "Discord OpenBot'tan beklemesini istedi. {time} saatinde tekrar deneyecek.",
  "connector.discord.reconnect": "Yeniden Bağlan",
  "connector.discord.resume": "Sürdür",
  // {action} Pause gibi bir düğmedir; {name} Discord sunucusunun adıdır.
  "connector.discord.rowAction": "{action}: {name}",
  "connector.discord.orchestratorTitle": "Discord Düzenleyicisi",
  "connector.discord.orchestratorDescription":
    "Bu ajan Discord'dan gelen her isteği alır. Kısa olanları kendisi yanıtlar, diğer işleri doğru ajana iletir ve yanıtı kanalda verir.",
  "connector.discord.orchestratorNoneDescription":
    "Discord Düzenleyicisini ekleyin, aksi takdirde Discord yanıt alamaz.",
  "connector.discord.channelsNote": "OpenBot, rolünün görebildiği kanalları görür.",
  // Bağlanma iletişim kutusu. Adımlar sayı olarak gösterilir; ekran okuyucular adları okur.
  "connector.discord.stepWorkspace": "Discord sunucusu",
  "connector.discord.stepAgent": "Ajan",
  "connector.discord.connectTitle": "Bir Discord sunucusuna bağlanın",
  "connector.discord.connectDescription": "OpenBot, Discord sunucusuna OpenBot adında bir bot ekler.",
  "connector.discord.connectStepBrowser": "Discord tarayıcınızda açılır",
  "connector.discord.connectStepAllow": "Sunucuyu seçin, ardından Yetkilendir'e tıklayın",
  "connector.discord.connectStepReturn": "Discord işlemi tamamlandığında bu iletişim kutusu devam eder",
  "connector.discord.connectInDiscord": "Discord'da Bağlan",
  "connector.discord.connectWaiting": "Discord bekleniyor. Yetkilendirmeyi tarayıcınızda tamamlayın.",
  "connector.discord.agentStepTitle": "Discord Düzenleyicisini ekleyin",
  // {workspace} Discord sunucusunun adıdır.
  "connector.discord.orchestratorName": "Discord Düzenleyicisi",
  "connector.discord.orchestratorRole": "Discord'da yanıt verir ve ekibe sorar",
  "connector.discord.orchestratorDoesReceive": "Her Discord isteğini ilk olarak alır",
  "connector.discord.orchestratorDoesAnswer": "Yanıtı Discord kanalında verir",
  "connector.discord.orchestratorModel": "Model",
  "connector.discord.doneTitle": "OpenBot {workspace} içinde",
  "connector.discord.doneDescription": "Bir kanalda @OpenBot'tan bahsedin. Devam etmek için OpenBot'a yanıt verin.",
  "connector.discord.done": "Bitti",
  "connector.discord.disconnectDescription":
    "OpenBot {workspace} içinde yanıt vermeyi bırakır ve Discord bağlantısını bu bilgisayardan kaldırır.",
  "connector.discord.disconnectDescriptionHost":
    "OpenBot {workspace} içinde yanıt vermeyi bırakır ve Discord bağlantısını {host} üzerinden kaldırır.",
  "connector.discord.removeEffectKept": "Konuşmalar ve Discord Düzenleyicisi OpenBot'ta kalır.",
  "connector.discord.removeEffectDeleted": "Discord Düzenleyicisi ve konuşmaları OpenBot'tan silinir.",
  "connector.discord.keep": "Bağlı tut",
  "connector.discord.close": "Kapat",
  // Sunucu ayarları > Bağlayıcılar > Telegram: her sohbet tek OpenBot botunu ekler ve Telegram
  // Düzenleyicisi ajanı tüm sohbetlerin mesajlarını alır, ekibe sorar ve yanıtlar.
  "connector.telegram.title": "Telegram",
  "connector.telegram.description":
    "OpenBot botunu bir Telegram grubuna ekleyin veya botla doğrudan bir sohbet açın. Telegram Düzenleyicisi doğru ajana sorar ve yanıtlar.",
  "connector.telegram.statusNotSetUp": "Ayarlanmadı",
  "connector.telegram.statusConnected": "Bağlandı",
  // {count} bağlı Telegram sohbetlerinin sayısıdır.
  "connector.telegram.summaryConnected": {
    one: "{count} sohbet · Telegram Düzenleyicisi yanıtlıyor",
    other: "{count} sohbet · Telegram Düzenleyicisi yanıtlıyor",
  },
  "connector.telegram.summaryNoAgent": {
    one: "{count} sohbet · Henüz yanıt veren bir ajan yok",
    other: "{count} sohbet · Henüz yanıt veren bir ajan yok",
  },
  "connector.telegram.attentionTitle": {
    one: "{count} sohbetin ilgilenilmesi gerekiyor",
    other: "{count} sohbetin ilgilenilmesi gerekiyor",
  },
  "connector.telegram.connect": "Telegram'a Bağlan",
  "connector.telegram.addAgent": "Ajan ekle",
  "connector.telegram.actionFailed": "Telegram değişikliği kabul etmedi",
  "connector.telegram.chatsTitle": "Sohbetler",
  "connector.telegram.groupDescription": "Kullanıcılar bottan bahseder veya mesajlarını yanıtlar.",
  "connector.telegram.directDescription": "Bu sohbetteki her mesaj Telegram Düzenleyicisine gider.",
  "connector.telegram.helpRemoved":
    "OpenBot botu artık bu sohbette değil. Sohbetin bağlantısını kesin, sonra botu yeniden ekleyin.",
  "connector.telegram.helpRelayUnavailable":
    "OpenBot bu bilgisayarda Telegram mesajlarını alamıyor. Oturum açın, Sunucu ayarlarında bu bilgisayara bir ad verin ve OpenBot'u açık tutun.",
  "connector.telegram.helpRelayUnavailableHost":
    "{host} üzerindeki OpenBot Telegram mesajlarını alamıyor. {host} üzerinde oturum açın, Sunucu ayarlarında sunucuya bir ad verin ve OpenBot'u açık tutun.",
  "connector.telegram.helpError": "OpenBot bu sohbete ulaşamıyor. Yeniden bağlanın veya sohbetin bağlantısını kesin.",
  "connector.telegram.retryAt": "Telegram OpenBot'tan beklemesini istedi. {time} saatinde tekrar deneyecek.",
  "connector.telegram.pause": "Duraklat",
  "connector.telegram.resume": "Sürdür",
  "connector.telegram.reconnect": "Yeniden Bağlan",
  "connector.telegram.disconnectChat": "Bağlantıyı Kes",
  // {action} Pause gibi bir düğmedir; {name} sohbet adıdır.
  "connector.telegram.rowAction": "{action}: {name}",
  "connector.telegram.linkTitle": "Başka bir sohbet bağlayın",
  "connector.telegram.linkDescription": "Telegram tarayıcınızda açılır. Sohbet bağlandığında burada görünür.",
  "connector.telegram.linkWaiting": "Telegram bekleniyor. Telegram'da sohbeti seçin.",
  "connector.telegram.addToGroup": "Bir gruba ekle",
  "connector.telegram.openDirectChat": "Doğrudan sohbet aç",
  "connector.telegram.orchestratorTitle": "Telegram Düzenleyicisi",
  "connector.telegram.orchestratorDescription":
    "Bu ajan tüm Telegram sohbetlerinizden OpenBot'a gelen mesajları alır. Kısa olanları kendisi yanıtlar, diğer işleri doğru ajana iletir ve yanıtı sohbette yayınlar.",
  "connector.telegram.orchestratorNoneDescription":
    "Telegram Düzenleyicisini ekleyin, aksi takdirde Telegram yanıt alamaz.",
  "connector.telegram.mentionNote":
    "Bir grupta bottan bahsedin veya mesajlarını yanıtlayın. Doğrudan sohbette her mesaj bota gider.",
  // Bağlanma iletişim kutusu. Adımlar sayı olarak gösterilir; ekran okuyucular adları okur.
  "connector.telegram.stepChat": "Sohbet",
  "connector.telegram.stepAgent": "Ajan",
  "connector.telegram.connectTitle": "Bir Telegram sohbeti bağlayın",
  "connector.telegram.connectDescription":
    "OpenBot botunu bir gruba ekleyin veya botla doğrudan bir sohbet açın. Tek bir bot tüm sohbetlerinize hizmet eder.",
  "connector.telegram.connectStepBrowser": "Telegram tarayıcınızda açılır",
  "connector.telegram.connectStepPick": "Grubu seçin veya doğrudan sohbette Başlat'a dokunun",
  "connector.telegram.connectStepReturn": "Sohbet bağlandığında bu iletişim kutusu devam eder",
  "connector.telegram.connectWaiting": "Telegram bekleniyor. Telegram'da sohbeti seçin.",
  "connector.telegram.agentStepTitle": "Telegram Düzenleyicisini ekleyin",
  // {chat} Telegram sohbetinin adıdır.
  "connector.telegram.agentStepDescription":
    "Bu yeni ajan, {chat} içinde ve daha sonra bağladığınız her sohbette OpenBot'a gelen mesajları yanıtlar.",
  "connector.telegram.orchestratorName": "Telegram Düzenleyicisi",
  "connector.telegram.orchestratorRole": "Telegram'da yanıt verir ve ekibe sorar",
  "connector.telegram.orchestratorDoesReceive": "OpenBot'a gelen her Telegram mesajını ilk olarak alır",
  "connector.telegram.orchestratorDoesAnswer": "Yanıtı Telegram sohbetinde yayınlar",
  "connector.telegram.orchestratorModel": "Model",
  "connector.telegram.doneTitle": "OpenBot {chat} içinde",
  "connector.telegram.done": "Bitti",
  "connector.telegram.leaveDescription":
    "OpenBot botu {chat} sohbetinden ayrılır ve OpenBot orada yanıt vermeyi bırakır.",
  "connector.telegram.disconnectEffect":
    "{chat} içindeki kişiler artık OpenBot botu aracılığıyla ajanlarınıza ulaşamaz.",
  "connector.telegram.removeEffectKept": "Konuşmalar ve Telegram Düzenleyicisi OpenBot'ta kalır.",
  "connector.telegram.removeEffectDeleted":
    "Bu son sohbet olduğundan Telegram Düzenleyicisi ve konuşmaları OpenBot'tan silinir.",
  "connector.telegram.keep": "Bağlı tut",
  "connector.telegram.close": "Kapat",
  "connector.onePassword.title": "1Password",
  "connector.onePassword.description":
    "Ajanların OpenBot tarayıcısında sitelere giriş yapabilmesi için özel bir 1Password kasasını bir hizmet hesabı aracılığıyla OpenBot ile paylaşın.",
  "connector.onePassword.howItWorks":
    "Bağlanma, 1Password hesabınızda “Shared with OpenBot” adlı bir kasa ve yalnızca bu kasayı okuyabilen bir hizmet hesabı oluşturur. OpenBot kayıtlı girişleri bu bilgisayardaki kendi tarayıcısında doldurur; bu nedenle yalnızca o kasaya taşıdığınız öğeler paylaşılır. Ajanlar hiçbir zaman parola görmez.",
  "connector.onePassword.connect": "1Password'e Bağlan",
  "connector.onePassword.setupTitle": "Kurulum",
  "connector.onePassword.stepCliTitle": "1Password CLI'yi yükleyin",
  "connector.onePassword.stepCliChecking": "Bu bilgisayarda 1Password CLI aranıyor",
  "connector.onePassword.stepCliInstalling": "1Password CLI, 1Password'den indiriliyor",
  "connector.onePassword.stepCliReady": "{version} sürümü yüklü.",
  "connector.onePassword.stepCliMissing":
    "OpenBot bunu 1Password'den kendi klasörüne indirir. Yönetici parolası gerekmez.",
  "connector.onePassword.stepCliManual":
    "OpenBot bunu bu bilgisayara yükleyemiyor. 1Password'den yükleyin, ardından bu sayfaya dönün.",
  "connector.onePassword.installCli": "Yükle",
  "connector.onePassword.stepAppTitle": "CLI entegrasyonunu açın",
  "connector.onePassword.stepAppDescription":
    "1Password uygulamasında Settings > Developer bölümünü açın ve “Integrate with 1Password CLI” seçeneğini açın.",
  "connector.onePassword.stepAppReady": "1Password uygulaması, CLI'nin paylaşılan kasayı oluşturmasına izin veriyor.",
  "connector.onePassword.openApp": "1Password'ü Aç",
  "connector.onePassword.checkAgain": "Tekrar denetle",
  "connector.onePassword.stepVaultTitle": "Paylaşılan kasayı oluşturun",
  "connector.onePassword.stepVaultDescription":
    "OpenBot, “Shared with OpenBot” kasasını ve yalnızca onu okuyabilen bir hizmet hesabı oluşturur. 1Password sizden onay ister.",
  "connector.onePassword.useToken": "Bunun yerine bir hizmet hesabı belirteci kullan",
  "connector.onePassword.tokenLabel": "Hizmet hesabı belirteci",
  "connector.onePassword.tokenPlaceholder": "ops_…",
  "connector.onePassword.connectWithToken": "Bağlan",
  "connector.onePassword.approveInApp": "İsteği 1Password uygulamasında onaylayın",
  "connector.onePassword.cancel": "İptal",
  "connector.onePassword.chooseAccountTitle": "Bir hesap seçin",
  "connector.onePassword.chooseAccountDescription": "OpenBot paylaşılan kasayı seçtiğiniz hesapta oluşturur.",
  "connector.onePassword.useAccount": "Bu hesabı kullan",
  "connector.onePassword.vaultTitle": "Paylaşılan kasa",
  "connector.onePassword.vaultDescription":
    "Ajanların bir girişle oturum açmasına izin vermek için girişi 1Password'de bu kasaya taşıyın. Durdurmak için kaldırın.",
  "connector.onePassword.loginsLoading": "Girişler 1Password'den okunuyor",
  "connector.onePassword.loginCount": {
    one: "{count} giriş",
    other: "{count} giriş",
  },
  "connector.onePassword.disconnect": "Bağlantıyı Kes",
  "connector.onePassword.disconnectTitle": "1Password Bağlantısını Kes",
  "connector.onePassword.disconnectSummary":
    "OpenBot belirteci unutur. Kasa ve hizmet hesabı 1Password'de kalır; artık gerekmiyorsa onları orada kaldırın.",
  "connector.onePassword.actionFailed": "OpenBot 1Password bağlantısını değiştiremedi.",
  "connector.onePassword.statusConnected": "Bağlandı",
  "connector.onePassword.statusConnecting": "Bağlanıyor",
  "connector.onePassword.statusNotSetUp": "Kurulmadı",
  "connector.onePassword.descriptionHost":
    "Ayrı bir 1Password kasasını bir hizmet hesabıyla {host} üzerindeki OpenBot ile paylaşın; böylece {host} üzerindeki ajanlar onun tarayıcısında sitelere giriş yapabilir.",
  "connector.onePassword.howItWorksHost":
    "{host} bir hizmet hesabı belirteciyle bağlanır. 1Password.com'da yalnızca OpenBot ile paylaştığınız kasayı okuyabilen bir hizmet hesabı oluşturun ve belirtecini buraya yapıştırın. {host} belirteci denetler ve saklar; bu bilgisayar saklamaz. Ajanlar hiçbir zaman parola görmez.",
  "connector.onePassword.disconnectSummaryHost":
    "{host} belirteci unutur. Kasa ve hizmet hesabı 1Password'de kalır; artık gerekmiyorsa onları orada kaldırın.",
  "connector.bitwarden.title": "Bitwarden",
  "connector.bitwarden.description": "Tarayıcı girişlerini Bitwarden'dan doldurun.",
  "connector.bitwarden.setup":
    "Bitwarden CLI'yi yükleyin ve bw login ile oturum açın. Shared with OpenBot adlı bir klasör oluşturun ve içine yalnızca ajanların kullanabileceği girişleri koyun. bw unlock --raw komutunu çalıştırın ve oturum anahtarını aşağıya yapıştırın. Ana parolanızı yapıştırmayın.",
  "connector.bitwarden.scope":
    "Bu bilgisayardaki tüm ajanlar Shared with OpenBot içindeki eşleşen girişleri kullanabilir. OpenBot tam HTTPS kaynaklarını kullanır. Ana parola istemi veya özel URI eşleştirme kuralı gerektiren öğeleri kullanmaz.",
  "connector.bitwarden.session":
    "Oturum anahtarı bellekte kalır. Kasa 8 saat kullanılmazsa veya OpenBot kapanırsa tekrar bağlanın. Bağlantıyı kesmek OpenBot erişimini durdurur; diğer Bitwarden istemcilerini kilitlemez.",
  "connector.bitwarden.sessionKey": "Bitwarden oturum anahtarı",
  "connector.bitwarden.connect": "Bitwarden'a Bağlan",
  "connector.bitwarden.disconnect": "Bitwarden Bağlantısını Kes",
  "connector.bitwarden.connected": "Bağlandı",
  "connector.bitwarden.disconnected": "Bağlı değil",
  "connector.bitwarden.actionFailed": "OpenBot Bitwarden bağlantısını değiştiremedi.",
