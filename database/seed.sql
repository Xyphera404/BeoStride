SET NAMES utf8mb4;
USE beostride;
SET FOREIGN_KEY_CHECKS = 0;
-- DEMONSTRACIONI PODACI: sve ispod su izmišljeni probni podaci, nisu zvanične informacije o trci.
TRUNCATE emergency_history; TRUNCATE emergencies; TRUNCATE geofence_alerts; TRUNCATE position_history; TRUNCATE positions;
DELETE FROM posts;
DELETE FROM sponsors;
DELETE FROM race_results;
DELETE FROM race_schedule;
DELETE FROM volunteers;
DELETE FROM runners;
DELETE FROM race_categories;
DELETE FROM race_route_sections;
DELETE FROM race_routes;
DELETE FROM race_info;
DELETE FROM sessions;
DELETE FROM rate_limits;
DELETE FROM contact_messages;
DELETE FROM users;
ALTER TABLE users AUTO_INCREMENT = 1;
INSERT INTO users (id,name,email,password_hash,role,phone) VALUES
(1,'Admin Tim','admin@beostride.rs','$2y$10$PZFnwhc.BuHUHRNhFscGWuuRPZeL1EQwwhp62gCDzqy/1hTL8LVkO','admin',NULL),
(2,'Nikola Jovanović','trkac@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(3,'Ana Petrović','trkac2@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(4,'Stefan Ilić','trkac3@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(5,'Milica Đorđević','trkac4@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(6,'Luka Marković','trkac5@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(7,'Jelena Stanković','trkac6@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(8,'Marko Nikolić','trkac7@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(9,'Teodora Pavlović','trkac8@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(10,'Vuk Simić','trkac9@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(11,'Sara Kostić','trkac10@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(12,'Filip Todorović','trkac11@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(13,'Ivana Ristić','trkac12@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(14,'Uroš Lazić','trkac13@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(15,'Katarina Mitić','trkac14@beostride.rs','$2y$10$y9tGKMXzBxJdOi1TqxMwU.rqvEhmfIzABN09EF9InYP6sRNmyPJda','runner',NULL),
(16,'Dunja Vasić','volonter@beostride.rs','$2y$10$FxVFmV6TVknB7s0XsqqJeeFuM.uM4m2T7BdAzWgisjtQM/JqXXOcC','volunteer','060 111 2201'),
(17,'Ognjen Savić','volonter2@beostride.rs','$2y$10$FxVFmV6TVknB7s0XsqqJeeFuM.uM4m2T7BdAzWgisjtQM/JqXXOcC','volunteer','060 111 2202'),
(18,'Mina Perić','volonter3@beostride.rs','$2y$10$FxVFmV6TVknB7s0XsqqJeeFuM.uM4m2T7BdAzWgisjtQM/JqXXOcC','volunteer','060 111 2203'),
(19,'Aleksa Đurić','volonter4@beostride.rs','$2y$10$FxVFmV6TVknB7s0XsqqJeeFuM.uM4m2T7BdAzWgisjtQM/JqXXOcC','volunteer','060 111 2204'),
(20,'Tamara Bogdanović','volonter5@beostride.rs','$2y$10$FxVFmV6TVknB7s0XsqqJeeFuM.uM4m2T7BdAzWgisjtQM/JqXXOcC','volunteer','060 111 2205'),
(21,'Pavle Živković','volonter6@beostride.rs','$2y$10$FxVFmV6TVknB7s0XsqqJeeFuM.uM4m2T7BdAzWgisjtQM/JqXXOcC','volunteer','060 111 2206'),
(22,'Nina Obradović','volonter7@beostride.rs','$2y$10$FxVFmV6TVknB7s0XsqqJeeFuM.uM4m2T7BdAzWgisjtQM/JqXXOcC','volunteer','060 111 2207');
INSERT INTO race_info (info_key,info_value) VALUES
('demo_data','1'),
('name','BeoStride Beogradski maraton'),
('short_name','BeoStride'),
('edition','2027'),
('date','2027-04-18'),
('date_confirmed','1'),
('start_time','09:00'),
('location','Beograd, Srbija'),
('start_place','Dom Narodne skupštine'),
('finish_place','Dom Narodne skupštine'),
('tagline','Beograd trči. Vi ste na mapi.'),
('intro','Maraton kroz srce Beograda: preko Save, pored Ade Ciganlije i duž zemunskog keja. Pratite svaku deonicu uživo.'),
('about','BeoStride maraton vodi kroz centar Beograda, preko Save, pored Ade Ciganlije i duž zemunskog keja.

Svaki trkač nosi svoju priču, a svaki volonter na deonici deo odgovornosti. Zato smo ceo događaj povezali jednom mapom: trkači se prate uživo, volonteri znaju ko im stiže, a gledaoci mogu da pronađu svoje favorite na stazi.'),
('contact_email','info@beostride.rs'),
('contact_phone','+381 11 000 0000'),
('contact_address','Trg Nikole Pašića 1, 11000 Beograd'),
('social_instagram',''),
('social_facebook',''),
('social_youtube',''),
('hero_image','/images/hero.jpg'),
('registration_open','1');
INSERT INTO race_routes (id,slug,name,distance_km,geojson,is_primary,is_demo) VALUES
(1,'glavna-staza','Glavna staza (demo)',24.435,'{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"name":"Demo staza"},"geometry":{"type":"LineString","coordinates":[[20.4655,44.8115],[20.465686,44.810786],[20.465871,44.810071],[20.466057,44.809357],[20.466243,44.808643],[20.466429,44.807929],[20.466614,44.807214],[20.4668,44.8065],[20.46674,44.8057],[20.46668,44.8049],[20.46662,44.8041],[20.46656,44.8033],[20.4665,44.8025],[20.4655,44.802288],[20.4645,44.802075],[20.4635,44.801862],[20.4625,44.80165],[20.4615,44.801438],[20.4605,44.801225],[20.4595,44.801012],[20.4585,44.8008],[20.4578,44.8014],[20.4571,44.802],[20.4564,44.8026],[20.4557,44.8032],[20.455,44.8038],[20.4543,44.8044],[20.4536,44.805],[20.4529,44.8056],[20.4522,44.8062],[20.45132,44.80566],[20.45044,44.80512],[20.44956,44.80458],[20.44868,44.80404],[20.4478,44.8035],[20.4472,44.80287],[20.4466,44.80224],[20.446,44.80161],[20.4454,44.80098],[20.4448,44.80035],[20.4442,44.79972],[20.4436,44.79909],[20.443,44.79846],[20.4424,44.79783],[20.4418,44.7972],[20.441031,44.796685],[20.440262,44.796169],[20.439492,44.795654],[20.438723,44.795138],[20.437954,44.794623],[20.437185,44.794108],[20.436415,44.793592],[20.435646,44.793077],[20.434877,44.792562],[20.434108,44.792046],[20.433338,44.791531],[20.432569,44.791015],[20.4318,44.7905],[20.430858,44.790192],[20.429917,44.789883],[20.428975,44.789575],[20.428033,44.789267],[20.427092,44.788958],[20.42615,44.78865],[20.425208,44.788342],[20.424267,44.788033],[20.423325,44.787725],[20.422383,44.787417],[20.421442,44.787108],[20.4205,44.7868],[20.4195,44.78697],[20.4185,44.78714],[20.4175,44.78731],[20.4165,44.78748],[20.4155,44.78765],[20.4145,44.78782],[20.4135,44.78799],[20.4125,44.78816],[20.4115,44.78833],[20.4105,44.7885],[20.410756,44.7892],[20.411011,44.7899],[20.411267,44.7906],[20.411522,44.7913],[20.411778,44.792],[20.412033,44.7927],[20.412289,44.7934],[20.412544,44.7941],[20.4128,44.7948],[20.41214,44.7954],[20.41148,44.796],[20.41082,44.7966],[20.41016,44.7972],[20.4095,44.7978],[20.40884,44.7984],[20.40818,44.799],[20.40752,44.7996],[20.40686,44.8002],[20.4062,44.8008],[20.405608,44.801392],[20.405015,44.801985],[20.404423,44.802577],[20.403831,44.803169],[20.403238,44.803762],[20.402646,44.804354],[20.402054,44.804946],[20.401462,44.805538],[20.400869,44.806131],[20.400277,44.806723],[20.399685,44.807315],[20.399092,44.807908],[20.3985,44.8085],[20.399236,44.809021],[20.399971,44.809543],[20.400707,44.810064],[20.401443,44.810586],[20.402179,44.811107],[20.402914,44.811629],[20.40365,44.81215],[20.404386,44.812671],[20.405121,44.813193],[20.405857,44.813714],[20.406593,44.814236],[20.407329,44.814757],[20.408064,44.815279],[20.4088,44.8158],[20.409859,44.815841],[20.410918,44.815882],[20.411976,44.815924],[20.413035,44.815965],[20.414094,44.816006],[20.415153,44.816047],[20.416212,44.816088],[20.417271,44.816129],[20.418329,44.816171],[20.419388,44.816212],[20.420447,44.816253],[20.421506,44.816294],[20.422565,44.816335],[20.423624,44.816376],[20.424682,44.816418],[20.425741,44.816459],[20.4268,44.8165],[20.4277,44.8169],[20.4286,44.8173],[20.4295,44.8177],[20.4304,44.8181],[20.4313,44.8185],[20.4322,44.8189],[20.4331,44.8193],[20.434,44.8197],[20.4349,44.8201],[20.4358,44.8205],[20.435175,44.821081],[20.43455,44.821663],[20.433925,44.822244],[20.4333,44.822825],[20.432675,44.823406],[20.43205,44.823988],[20.431425,44.824569],[20.4308,44.82515],[20.430175,44.825731],[20.42955,44.826313],[20.428925,44.826894],[20.4283,44.827475],[20.427675,44.828056],[20.42705,44.828637],[20.426425,44.829219],[20.4258,44.8298],[20.425167,44.830405],[20.424533,44.83101],[20.4239,44.831614],[20.423267,44.832219],[20.422633,44.832824],[20.422,44.833429],[20.421367,44.834033],[20.420733,44.834638],[20.4201,44.835243],[20.419467,44.835848],[20.418833,44.836452],[20.4182,44.837057],[20.417567,44.837662],[20.416933,44.838267],[20.4163,44.838871],[20.415667,44.839476],[20.415033,44.840081],[20.4144,44.840686],[20.413767,44.84129],[20.413133,44.841895],[20.4125,44.8425],[20.413436,44.8422],[20.414373,44.8419],[20.415309,44.8416],[20.416245,44.8413],[20.417182,44.841],[20.418118,44.8407],[20.419055,44.8404],[20.419991,44.8401],[20.420927,44.8398],[20.421864,44.8395],[20.4228,44.8392],[20.423486,44.838629],[20.424171,44.838057],[20.424857,44.837486],[20.425543,44.836914],[20.426229,44.836343],[20.426914,44.835771],[20.4276,44.8352],[20.428286,44.834629],[20.428971,44.834057],[20.429657,44.833486],[20.430343,44.832914],[20.431029,44.832343],[20.431714,44.831771],[20.4324,44.8312],[20.433086,44.830629],[20.433771,44.830057],[20.434457,44.829486],[20.435143,44.828914],[20.435829,44.828343],[20.436514,44.827771],[20.4372,44.8272],[20.4376,44.826486],[20.438,44.825771],[20.4384,44.825057],[20.4388,44.824343],[20.4392,44.823629],[20.4396,44.822914],[20.44,44.8222],[20.4404,44.821486],[20.4408,44.820771],[20.4412,44.820057],[20.4416,44.819343],[20.442,44.818629],[20.4424,44.817914],[20.4428,44.8172],[20.443878,44.816978],[20.444956,44.816756],[20.446033,44.816533],[20.447111,44.816311],[20.448189,44.816089],[20.449267,44.815867],[20.450344,44.815644],[20.451422,44.815422],[20.4525,44.8152],[20.452217,44.815917],[20.451933,44.816633],[20.45165,44.81735],[20.451367,44.818067],[20.451083,44.818783],[20.4508,44.8195],[20.451086,44.820257],[20.451371,44.821014],[20.451657,44.821771],[20.451943,44.822529],[20.452229,44.823286],[20.452514,44.824043],[20.4528,44.8248],[20.4538,44.824967],[20.4548,44.825133],[20.4558,44.8253],[20.4568,44.825467],[20.4578,44.825633],[20.4588,44.8258],[20.4598,44.825967],[20.4608,44.826133],[20.4618,44.8263],[20.4628,44.826467],[20.4638,44.826633],[20.4648,44.8268],[20.465178,44.8261],[20.465556,44.8254],[20.465933,44.8247],[20.466311,44.824],[20.466689,44.8233],[20.467067,44.8226],[20.467444,44.8219],[20.467822,44.8212],[20.4682,44.8205],[20.46745,44.819913],[20.4667,44.819325],[20.46595,44.818738],[20.4652,44.81815],[20.46445,44.817563],[20.4637,44.816975],[20.46295,44.816388],[20.4622,44.8158],[20.46275,44.815083],[20.4633,44.814367],[20.46385,44.81365],[20.4644,44.812933],[20.46495,44.812217],[20.4655,44.8115]]}}]}',1,1);
INSERT INTO race_route_sections (id,route_id,name,start_km,end_km,sort_order) VALUES
(1,1,'Start i Slavija',0.0,4.398,1),
(2,1,'Savski kej',4.398,8.308,2),
(3,1,'Ada Ciganlija',8.308,12.217,3),
(4,1,'Novi Beograd',12.217,16.127,4),
(5,1,'Ušće i Zemun',16.127,20.525,5),
(6,1,'Dorćol i cilj',20.525,24.435,6);
INSERT INTO race_categories (id,slug,name,distance_km,description,start_time,sort_order) VALUES
(1,'maraton','Maraton',42.195,'Klasična distanca od 42,195 km kroz ceo grad.','09:00:00',1),
(2,'polumaraton','Polumaraton',21.0975,'Polovina maratona za one koji žele ozbiljan izazov.','09:15:00',2),
(3,'10k','Trka na 10 km',10.0,'Brza i prijatna distanca, idealna za početak takmičarske sezone.','10:00:00',3),
(4,'5k','Fun Run 5 km',5.0,'Rekreativna trka za porodice, prijatelje i početnike.','10:30:00',4);
INSERT INTO race_schedule (event_date,start_time,title,place,description,sort_order) VALUES
('2027-04-17','10:00','Otvaranje sajma maratona','Sajam Beograd','Preuzimanje startnih paketa i sajam sportske opreme',1),
('2027-04-17','18:00','Zatvaranje sajma','Sajam Beograd',NULL,2),
('2027-04-18','07:00','Otvaranje startne zone','Dom Narodne skupštine',NULL,3),
('2027-04-18','08:30','Zajedničko zagrevanje','Startna zona',NULL,4),
('2027-04-18','09:00','Start maratona','Dom Narodne skupštine',NULL,5),
('2027-04-18','09:15','Start polumaratona','Dom Narodne skupštine',NULL,6),
('2027-04-18','10:00','Start trke na 10 km','Dom Narodne skupštine',NULL,7),
('2027-04-18','10:30','Start Fun Run-a 5 km','Dom Narodne skupštine',NULL,8),
('2027-04-18','15:00','Zatvaranje staze','Cilj',NULL,9),
('2027-04-18','15:30','Proglašenje pobednika','Bina kod cilja',NULL,10);
INSERT INTO race_results (edition_year,category_id,place,runner_name,gender,club,finish_time_sec,is_demo) VALUES
(2026,1,1,'Dejan Radić','M','TK Zemun',8567,1),
(2026,1,2,'Bojan Tasić','M','AK Crvena zvezda',8944,1),
(2026,1,3,'Igor Milošević','M','AK Košutnjak',9116,1),
(2026,1,4,'Nenad Savić','M','Rekreativac',9520,1),
(2026,1,5,'Petar Mijatović','M','AK Crvena zvezda',9933,1),
(2026,1,6,'Zoran Blagojević','M','AK Crvena zvezda',10304,1),
(2026,1,7,'Darko Janković','M','AK Košutnjak',10649,1),
(2026,1,8,'Aleksandar Kovačević','M','AK Crvena zvezda',10770,1),
(2026,1,9,'Miloš Stojanović','M','AK Dunav',10931,1),
(2026,1,10,'Vladimir Đukić','M','AK Dunav',11198,1),
(2026,1,11,'Goran Popović','M','AK Dunav',11548,1),
(2026,1,12,'Branko Lukić','M','AK Partizan',11919,1),
(2026,1,1,'Marija Lukić','Z','AK Košutnjak',9952,1),
(2026,1,2,'Sanja Vuković','Z','TK Zemun',10275,1),
(2026,1,3,'Dragana Cvetković','Z','TK Zemun',10573,1),
(2026,1,4,'Tijana Ilić','Z','AK Partizan',10885,1),
(2026,1,5,'Milena Božović','Z','AK Partizan',11267,1),
(2026,1,6,'Jovana Marinković','Z','AK Partizan',11426,1),
(2026,1,7,'Nataša Petković','Z','AK Dunav',11720,1),
(2026,1,8,'Ivana Matić','Z','AK Crvena zvezda',12125,1),
(2026,1,9,'Biljana Tomić','Z','TK Zemun',12394,1),
(2026,1,10,'Andrea Kostić','Z','AK Košutnjak',12748,1),
(2026,1,11,'Vesna Nedeljković','Z','TK Zemun',13163,1),
(2026,1,12,'Dunja Šaranović','Z','AK Partizan',13295,1);
INSERT INTO runners (id,user_id,bib_number,category_id,club,gender,birth_year,city,status,best_pace_sec) VALUES
(1,2,101,1,'AK Dunav','M',1998,'Beograd','confirmed',284),
(2,3,102,1,'AK Košutnjak','Z',1999,'Beograd','confirmed',305),
(3,4,117,1,'Rekreativac','M',1991,'Novi Sad','confirmed',331),
(4,5,124,1,'AK Dunav','Z',1990,'Beograd','confirmed',318),
(5,6,133,1,'TK Zemun','M',2000,'Zemun','confirmed',262),
(6,7,148,1,'Rekreativac','Z',1982,'Beograd','confirmed',372),
(7,8,156,1,'TK Zemun','M',1984,'Zemun','confirmed',346),
(8,9,171,1,'AK Košutnjak','Z',2001,'Beograd','confirmed',297),
(9,10,189,1,'Rekreativac','M',1997,'Beograd','confirmed',358),
(10,11,203,1,'AK Dunav','Z',1993,'Pančevo','confirmed',339),
(11,12,217,1,'Rekreativac','M',1992,'Beograd','confirmed',365),
(12,13,230,1,'TK Zemun','Z',1985,'Zemun','confirmed',401),
(13,14,244,1,'AK Košutnjak','M',1974,'Beograd','confirmed',389),
(14,15,258,1,'Rekreativac','Z',2002,'Beograd','confirmed',322);
INSERT INTO volunteers (id,user_id,section_id,phone) VALUES
(1,16,1,'060 111 2201'),
(2,17,2,'060 111 2202'),
(3,18,3,'060 111 2203'),
(4,19,4,'060 111 2204'),
(5,20,5,'060 111 2205'),
(6,21,6,'060 111 2206'),
(7,22,6,'060 111 2207');
INSERT INTO posts (slug,title,excerpt,body,cover_image,author_id,status,published_at) VALUES
('prijave-za-maraton-su-otvorene','Prijave za maraton su otvorene','Registrujte nalog, izaberite distancu i dobijte svoj startni broj.','Prijave za sve četiri distance su otvorene. Registracija traje manje od dva minuta: napravite nalog, izaberite kategoriju i startni broj dobijate automatski.

Nakon prijave, u aplikaciji možete uključiti praćenje uživo, tako da vas porodica i prijatelji pronađu na mapi od starta do cilja.','/images/cover-training.jpg',1,'published','2026-12-01 10:00:00'),
('pracenje-trkaca-uzivo','Kako funkcioniše praćenje trkača uživo','Telefon šalje GPS poziciju, a mapa se osvežava u realnom vremenu.','Praćenje uživo koristi GPS vašeg telefona. Pozicija se šalje samo dok je praćenje uključeno, a gosti na javnoj mapi vide trkače bez ličnih podataka.

Ako trkač izađe sa zvanične staze, volonteri na deonici dobijaju obaveštenje. Isto tako, hitan poziv sa lokacijom stiže do svih volontera i organizatora.','/images/cover-route.jpg',1,'published','2026-12-02 12:00:00'),
('volonteri-traze-se','Tražimo volontere za deonice','Svaka deonica staze ima svog koordinatora. Pridružite se timu.','Volonteri su srce svake trke. Prijavite se kroz formular za registraciju, a organizatori će vam dodeliti deonicu staze.

Na dan trke vidite druge volontere, trkače u blizini i sva obaveštenja o hitnim slučajevima.','/images/cover-volunteers.jpg',1,'published','2026-12-03 09:00:00');
INSERT INTO emergencies (id,reporter_id,type,note,latitude,longitude,status,assigned_to,created_at,closed_at) VALUES
(1,21,'Povreda','Demo: trkač sa povredom skočnog zgloba, ekipa je preuzela.',44.8175,20.4455,'closed',22,'2026-12-01 09:35:00','2026-12-01 09:52:00');
INSERT INTO emergency_history (emergency_id,actor_id,action,from_status,to_status,note,created_at) VALUES
(1,21,'created',NULL,'sent',NULL,'2026-12-01 09:35:00'),(1,22,'status_change','sent','claimed',NULL,'2026-12-01 09:38:00'),(1,22,'status_change','claimed','closed',NULL,'2026-12-01 09:52:00');
SET FOREIGN_KEY_CHECKS = 1;
