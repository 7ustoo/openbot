  "error.import.tooManyFiles": "Dışa aktarım en fazla {limit} dosya içermelidir.",
  "error.import.diskSpace":
    "{name}: dosyaları için {size} GB boş disk alanı gerekiyor, boş alan {free} GB. Yer açın, ardından ajanı yeniden içe aktarın.",
  "error.import.entryDamaged": "Dosya, dışa aktarımda bozuk.",
  "error.import.foldersSkipped":
    ".git ve node_modules klasörlerindeki {number} dosya dışarıda bırakıldı. Bir araç bunları yeniden oluşturabilir.",
  "error.import.uploadDiskSpace":
    "Dışa aktarım sunucuda {size} GB boş disk alanı gerektiriyor ve {free} GB boş. Sunucuda yer açın, ardından dışa aktarımı yeniden seçin.",
  "error.import.remoteZipTooLargeOldHost":
    "Bu sunucu en fazla 100 MB'lık bir dışa aktarım kabul ediyor. Daha büyük bir dışa aktarımı içe aktarmak için sunucudaki OpenBot'u güncelleyin.",
  "error.import.skillRenamed":
    '{name}: "{skill}" becerisinin adı başka bir becerinin adına çok benziyor, bu yüzden "{renamed}" olarak kaydedildi.',
  "error.import.transferRemoteTooLarge":
    "Katılınan bir sunucu için aktarım dosyası 100 MB'tan küçük olmalıdır. Çalışma alanı dosyalarını kapatın veya daha az ajan dışa aktarın.",
  "error.import.transferNotFile": "Bu dosya bir OpenBot aktarım dosyası değil.",
  "error.import.transferNewer":
    "Bu dosyayı OpenBot'un daha yeni bir sürümü oluşturdu. OpenBot'u güncelleyin ve tekrar deneyin.",
  "error.import.transferEmpty": "Dosyada hiç ajan ve ayar yok.",
  "error.import.transferTooLarge":
    "Bir aktarım dosyası 2 GB'tan ve 50.000 dosyadan küçük olmalıdır. Çalışma alanı dosyalarını kapatın veya daha az ajan dışa aktarın.",
  "error.import.transferAgentInvalid": "Dosyadaki {number}. ajan geçersiz, bu yüzden atlanıyor.",
  "error.import.transferSettingsInvalid": "Dosyadaki uygulama ayarları geçersiz, bu yüzden içe aktarılmıyor.",
  "error.import.transferModelMissing":
    '{name}: "{model}" modeli burada henüz kullanılamıyor, bu yüzden ajan varsayılan modeli kullanıyor. Sağlayıcısı hazır olduğunda modeli yeniden seçin.',
  "error.import.transferSettingSkipped": "{name} içe aktarılmadı. {reason}",
  "error.import.transferRunsSkipped": '{name}: "{routine}" rutininin çalıştırma geçmişi içe aktarılmadı.',
  "error.import.transferSharedSkillsSkipped": "Paylaşılan beceriler okunamadı, bu yüzden dosyada değiller.",
  "error.import.transferSharedSkillsNotAdded": "Dosyadaki paylaşılan beceriler bu sunucuya eklenemedi.",
  "error.import.transferMemberPreferencesSkipped": {
    one: "{count} üyenin seçimleri kaydedilemedi.",
    other: "{count} üyenin seçimleri kaydedilemedi.",
  },
  "error.import.transferSharedSkillExists":
    "Bu sunucuda bu ada ve farklı dosyalara sahip paylaşılan bir beceri zaten var.",
  "error.import.transferServerPreferencesSkipped": {
    one: "Dosyadaki {count} sunucu tercihi burada geçerli değil, bu yüzden içe aktarılmaz.",
    other: "Dosyadaki {count} sunucu tercihi burada geçerli değil, bu yüzden içe aktarılmaz.",
  },
  "error.import.transferRoutineFlowSkipped": "İçe aktarma bir rutin akışını dışarıda bıraktı. {reason}",
  "error.import.transferCustomAgentCommand":
    '{name}: özel ajanlar bir komut çalıştırdıkları için içe aktarılmaz. "{command}" komutunu kontrol edin ve ajanı Ayarlar\'da yeniden ekleyin.',
  "error.import.transferSkillLimit":
    "{name}: bir ajan en fazla {limit} beceriye sahip olabildiği için {total} becerisinden yalnızca ilk {limit} tanesi dosyada.",
  "error.import.transferFilesGone": "Dışa aktarma sürerken {number} dosya silindi, bu yüzden dosyada değiller.",
  "error.import.transferProviderKey": "{name}: API anahtarını Ayarlar'da yeniden girin.",
  "error.import.transferAgentEnv": "{name}: {names} değerlerini Ayarlar'da yeniden girin.",
  "error.import.transferMcpValues":
    "{name}: MCP sunucusu kapalı olarak eklendi. Komutunu kontrol edin, değerlerini ve tam adresini yeniden girin, ardından Pazaryeri, Uygulamalar bölümünde açın.",
  "error.import.transferMcpSignIn":
    "{name}: uygulama kapalı olarak eklendi. Yeniden bağlayın, ardından Pazaryeri, Uygulamalar bölümünde açın.",
  "error.import.transferValuesCleared":
    "{name}: bağımsız değişkenlerinden veya adresinden gizli bilgi içerebilecek değerler kaldırıldı. Bunları Ayarlar'da yeniden girin.",
  "error.import.transferSharedKept":
    "Paylaşılan klasördeki {number} dosya zaten burada, bu yüzden oldukları gibi korunuyor.",
  "error.import.transferPartSkipped":
    "Dosyanın bazı bölümleri içe aktarılamadı. Diğer bölümler bu sunucuda, bu yüzden dosyayı yeniden içe aktarmayın.",
