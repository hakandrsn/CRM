---
trigger: always_on
---

🏛️ MASTER RULE SET: Enterprise CRM Architecture
Bu proje; NestJS, PostgreSQL (JSONB), CASL, Event-Driven Architecture temelleri üzerine kuruludur. Aşağıdaki kurallar tartışmaya kapalıdır ve her kod bloğu bu standartlara uymak zorundadır.

1. Architectural Integrity (Mimari Bütünlük)
Modular Monolith (Domain-Driven Design): Proje kesinlikle "Modüler Monolit" yapısında olacaktır. Her domain (örn: User, Company, Auth, Sales) kendi modülü içinde izole edilecektir.

Yasak: Bir modülün service'i, başka bir modülün repository'sine asla doğrudan erişemez. İletişim sadece Public API (Service metodları) veya Event'ler üzerinden yapılmalıdır.

Dependency Injection Strictness: new ClassName() kullanımı yasaktır. Her bağımlılık NestJS DI Container üzerinden yönetilecektir.

Circular Dependency Zero Tolerance: Döngüsel bağımlılık (A -> B -> A) kesinlikle yasaktır. forwardRef() kullanımı sadece zorunlu hallerde ve dökümante edilerek yapılabilir; aksi takdirde mimari hata kabul edilir.

2. Database & Performance Strategy (PostgreSQL & Optimization)
JSONB & Dynamic Schemas:

Şirkete özel (Company-specific) veriler attributes isimli JSONB kolonlarında tutulacaktır.

Kural: JSONB kolonları üzerinde sık sorgu yapılacaksa (örn: "Departmanı IT olanlar"), mutlaka GIN Index oluşturulacaktır.

Tip Güvenliği: Veritabanında JSON olsa bile, kod tarafında bu JSON yapıları için mutlaka Interface veya Type tanımlanacaktır. any tipi yasaktır.

No "N+1" Queries: İlişkili veriler çekilirken relation yüklemeleri dikkatli yapılacaktır. Döngü içinde SQL sorgusu atmak (N+1 problemi) kesinlikle yasaktır. DataLoader veya LeftJoin kullanılacaktır.

Connection Pooling: Veritabanı bağlantıları global bir havuz (pool) üzerinden yönetilecek, gereksiz bağlantı açıp kapatma işlemi yapılmayacaktır.

3. Authorization & Security (CASL & JWT)
Stateless Auth & Caching:

AuthGuard sadece JWT validasyonuna bakacaktır.

PermissionsGuard (CASL), kullanıcının yetkilerini her istekte DB'den çekmeyecektir.

Mekanizma: Kullanıcı login olduğunda yetkileri hesaplanıp Redis'e (veya In-Memory Cache'e) atılacaktır. Guard, yetkiyi Cache'den okuyacaktır. Sadece yetki değişikliği event'i geldiğinde Cache invalidate edilecektir.

Field-Level Security:

API response'larında hassas veriler (örn: salary, personal_phone) kullanıcının yetkisine göre filtrelenecektir. Bu işlem Interceptor seviyesinde ClassSerializer ile yapılacaktır.

4. Code Quality & Clean Code (Reusable & Uncomplex)
Strict Typing: any kullanımı kesinlikle yasaktır. TypeScript strict: true modunda çalışılacaktır.

Fat Service, Skinny Controller: Controller'lar sadece HTTP isteğini karşılayıp, datayı validate edip Service'e iletmekle yükümlüdür. İş mantığı (Business Logic) asla Controller'da olamaz.

DTO (Data Transfer Object) Zorunluluğu:

Her endpoint için mutlaka InputDTO ve OutputDTO tanımlanacaktır.

class-validator ile tüm giriş verileri (JSON body dahil) sıkı bir şekilde doğrulanacaktır. Validate edilmemiş hiçbir veri işleme alınmayacaktır.

DRY (Don't Repeat Yourself): Aynı iş mantığı iki yerde tekrar ediyorsa, bu bir Utility veya SharedService haline getirilecektir.

5. Event-Driven & Async Operations
Decoupling: Uzun süren işlemler (Raporlama, Mail Gönderimi, Loglama) ana thread'i bloklamamalıdır. Bu işlemler EventEmitter2 ile asenkron hale getirilecektir.

Transactional Integrity: Kritik eventlerde (örn: Ödeme alındı -> Fatura oluştur) "Outbox Pattern" uygulanmasa bile, en azından Database Transaction (QueryRunner) içinde işlem yapılmalı, hata durumunda rollback garanti edilmelidir.

6. Logging & Monitoring (Pino)
Structured Logging: console.log kullanımı yasaktır. Sadece Pino logger kullanılacaktır.

Traceability: Her HTTP isteği için bir correlation_id (trace ID) üretilecek ve bu ID, o isteğe bağlı tüm loglarda, DB sorgularında ve fırlatılan eventlerde taşınacaktır. Böylece bir hatanın tüm yaşam döngüsü izlenebilir olacaktır.

Error Handling: Global bir AllExceptionsFilter kullanılacaktır. Hatalar kullanıcıya anlamlı, sisteme ise detaylı (stack trace ile) loglanacaktır.

7. Scalability & Resource Management (Low RAM)
Stream Processing: Büyük veri setleri (örn: Excel export/import) belleğe (RAM) yüklenmeden, Node.js Stream API kullanılarak işlenecektir.

Stateless Services: Servisler "State" tutmayacaktır. Gerekli tüm data parametre olarak gelmeli veya DB/Cache'den o an çekilmelidir. Bu, uygulamanın yatayda (horizontal scaling) büyümesini sağlar.

8. Manage and control: Yapılan her işlem docs/project-flow.md dosyasına işlenecek ve kullanılan her dto her flow akışı docs/for-frontend.md dosyasına nasıl kullanılması gerektiğini anlatacak.