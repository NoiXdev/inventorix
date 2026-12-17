## [3.0.1](https://github.com/NoiXdev/inventorix/compare/v3.0.0...v) (2026-12-17)

## [3.0.0](https://github.com/NoiXdev/inventorix/compare/v2.0.1...v3.0.0) (2026-12-16)


### Features

* **acceptance:** acceptance per category and check-out / check-in mails ([3f5ec86](https://github.com/NoiXdev/inventorix/commit/3f5ec868cf6dd00af5fb98cc75a9878bd3ac4219))
* **accessories:** accessories with category, manufacturer, supplier and location ([23c6230](https://github.com/NoiXdev/inventorix/commit/23c6230baaaa8bf9cfe1dceb2cfc044945cdaa49))
* **accessories:** check accessories out and in (Snipe-IT style) ([f54aa3e](https://github.com/NoiXdev/inventorix/commit/f54aa3eabb667f2639b294755eba85652cfc70f4))
* adding ddev sync ([50da65f](https://github.com/NoiXdev/inventorix/commit/50da65fe30d0cb10e7b6e51ce0b4264a5e735ca6))
* **alerts:** remind about leaving users who still hold items ([1c0456e](https://github.com/NoiXdev/inventorix/commit/1c0456e150782f45c0e0862fa1a00cd03581bc9a))
* **asset-models:** model number, category, depreciation, fieldset, image and more ([617f3cf](https://github.com/NoiXdev/inventorix/commit/617f3cfe64854929109890fd8b9c1e6234b4b4a8))
* **assets:** assignee, purchase/warranty, lifecycle fields and soft deletes ([bcc0cea](https://github.com/NoiXdev/inventorix/commit/bcc0cea251c186f6b07849b822e01eb03f172f18))
* **assets:** bulk check-in and bulk edit (Snipe-IT style) ([b8b7687](https://github.com/NoiXdev/inventorix/commit/b8b76870023bdcd43a1baca421c4ab7fc3ebdc4d))
* **assets:** QR code card on the asset detail page ([fddf029](https://github.com/NoiXdev/inventorix/commit/fddf029829c406f9a0b94a436ced54cf02febcbe))
* **audits:** audits, due check-ins and reminder mails (Snipe-IT style) ([27789e7](https://github.com/NoiXdev/inventorix/commit/27789e75948bde35ac4a8942035395bfc0478d8d))
* **auth:** Brix split frame for sign-in and set-password pages ([364c36c](https://github.com/NoiXdev/inventorix/commit/364c36c01ae6e6253f79b33eee58a91fdf668df7))
* **auth:** language choice on the sign-in pages ([3b0160f](https://github.com/NoiXdev/inventorix/commit/3b0160f32967e5b0bfe1c69a1e24a7f70e98c089))
* **auth:** remember me on the sign-in page ([154cb01](https://github.com/NoiXdev/inventorix/commit/154cb011416ea0dcc373b56f4f2f6ea37c8c92ef))
* **backend:** resolve asset owners through users ([681f811](https://github.com/NoiXdev/inventorix/commit/681f811a8ec242f5a022c4ef55b0cd5c02d3031e))
* **categories:** Category model with CRUD ([ccd4b31](https://github.com/NoiXdev/inventorix/commit/ccd4b316708efbb1d33b854276d0196552da923d))
* **categories:** drop asset types, assets take their category from the model ([3e5f540](https://github.com/NoiXdev/inventorix/commit/3e5f54078e7788d1b333a35b64d94f3be6093d7d))
* **checkout:** bulk checkout page ([0fa32a6](https://github.com/NoiXdev/inventorix/commit/0fa32a67d1e8c48cc45840561e197fecc1355c65))
* **checkout:** check-out and check-in through a shared CheckoutService ([3583d01](https://github.com/NoiXdev/inventorix/commit/3583d01b4c5dcac3e03d84b4193141118c3c849d))
* **components:** check components out to assets and back in ([bff3758](https://github.com/NoiXdev/inventorix/commit/bff3758b37f4963ccb39311800c9bf040e6f8608))
* **components:** components with stock ([e17b49b](https://github.com/NoiXdev/inventorix/commit/e17b49becfdd16915dc7304522449506c9ca9f36))
* **consumables:** consumables handed to users (Snipe-IT style) ([ccad18e](https://github.com/NoiXdev/inventorix/commit/ccad18eb5dafb8c61c4bd73e91f7a3e998082022))
* **custom-fields:** custom fields and fieldsets with CRUD ([6fe5f08](https://github.com/NoiXdev/inventorix/commit/6fe5f0835674643472c2c9dd92a77e35c945f573))
* **custom-fields:** dedicated assets columns for custom field values ([eec8a71](https://github.com/NoiXdev/inventorix/commit/eec8a71fae33aa7cb8376e6fd6dd28c7061a53ca))
* **data-table:** resizable, reorderable and toggleable columns with a sticky actions column ([7d4207f](https://github.com/NoiXdev/inventorix/commit/7d4207ff5683ba01f2b831e1c13c939f789b1e45))
* **db,models:** identity and asset ownership move from Person to User ([d1ce654](https://github.com/NoiXdev/inventorix/commit/d1ce6542a29226dcf3274002b804febcb887f202))
* **db:** creator() Blueprint macro and Creator trait for audit columns ([a6fa190](https://github.com/NoiXdev/inventorix/commit/a6fa19066c360056d44ec00f12d8c77fecc86e38))
* **db:** drop people table and Person model; redirect /app/people ([f41f2dc](https://github.com/NoiXdev/inventorix/commit/f41f2dc186009ba6468b5f6dd7a1cfcef978d66f))
* **db:** merge people identity into users, same UUID ([3c7b715](https://github.com/NoiXdev/inventorix/commit/3c7b715f470236fca923fb29c2deec84a0dbbfc0))
* **departments:** departments with manager and location ([4b90e7d](https://github.com/NoiXdev/inventorix/commit/4b90e7dd5a772a067107960e130d9e98d751c4b4))
* **depreciations:** Depreciation model with CRUD ([4a7fbaf](https://github.com/NoiXdev/inventorix/commit/4a7fbaf882d2d1ac34a6f63f17e1c32192283526))
* enable croepack ([a182901](https://github.com/NoiXdev/inventorix/commit/a1829011e66b101f636db7763a4c05e0360e775d))
* **i18n:** language field for users, users import and default language setting ([6a0ee8f](https://github.com/NoiXdev/inventorix/commit/6a0ee8fcd82b109431cb2629a5d3beb65b57c313))
* **i18n:** mails and PDFs in the recipient's language ([a690b9e](https://github.com/NoiXdev/inventorix/commit/a690b9ead5847f0ea8469237d1443ba439afbc13))
* **i18n:** per-user locale, default setting, locale middleware and translation export ([99c7b1d](https://github.com/NoiXdev/inventorix/commit/99c7b1dd481fb31f61b016bb9e24d635bdd3f551))
* **i18n:** t()/tc(), locale-aware formatting, Brix labels and language switcher ([d1f8f9f](https://github.com/NoiXdev/inventorix/commit/d1f8f9fba05b3b358928ac0706d5c1c338d68971))
* **i18n:** translate administration, catalogue, settings and report pages ([2ba5163](https://github.com/NoiXdev/inventorix/commit/2ba51630f65c1fb833f744130bed148ea6fd09ce))
* **i18n:** translate app shell and shared components ([b545949](https://github.com/NoiXdev/inventorix/commit/b5459492ecbc48e33d70d01f073f8c7aa66e38f9))
* **i18n:** translate assets, maintenances, handovers and kits ([5f888fc](https://github.com/NoiXdev/inventorix/commit/5f888fc86c6b4096b237a3c54b2760986c7cc062))
* **i18n:** translate licenses, accessories, consumables and components ([437242c](https://github.com/NoiXdev/inventorix/commit/437242c07e969e10d949fad657eeaaaa3f6e2490))
* **i18n:** translate server messages, enums, reports and history ([c2aa064](https://github.com/NoiXdev/inventorix/commit/c2aa06406248cda4fd8ebcb460f56b4e62ad6269))
* **import:** licenses, accessories, consumables and components ([772a137](https://github.com/NoiXdev/inventorix/commit/772a1375aa329ee259210d8395a088807dc97de9))
* **import:** shared import core; asset import reads xlsx and any column order ([e395de8](https://github.com/NoiXdev/inventorix/commit/e395de85867a5749ca4927cecc956d40e773346a))
* **import:** users and locations ([e3e5483](https://github.com/NoiXdev/inventorix/commit/e3e5483077bcf83be95471552201d2e9dedb1592))
* **kits:** check a kit out to a user in one step ([b66dae6](https://github.com/NoiXdev/inventorix/commit/b66dae681cc954332851801922348a5986f348b6))
* **kits:** predefined kits ([f959ab8](https://github.com/NoiXdev/inventorix/commit/f959ab8eeca70c9db196d06a4574ebb67114cd53))
* **licenses:** software licenses with seats (Snipe-IT style) ([04d250f](https://github.com/NoiXdev/inventorix/commit/04d250f35fced07e54628ea9c2a80ba52d748043))
* **locations:** list children under their parent with indent by default ([7832b76](https://github.com/NoiXdev/inventorix/commit/7832b76de1bce6ca68ff26c20b34dd3e6239f0ea))
* **maintenances:** asset page, dashboard and asset list ([eaaed80](https://github.com/NoiXdev/inventorix/commit/eaaed80e8140abf7fc01fd95d443c3894edb6dc2))
* **maintenances:** overview page with cost totals ([e3f2c54](https://github.com/NoiXdev/inventorix/commit/e3f2c54b899479e7bafad03b6592f40b46588475))
* **maintenances:** replace incidents with maintenances (backend) ([abbaeec](https://github.com/NoiXdev/inventorix/commit/abbaeec7073582dbc27561aff2622499888df7f0))
* **manufacturers:** contact, link, logo and notes fields ([a61f02a](https://github.com/NoiXdev/inventorix/commit/a61f02a4d25b0942d634eb70fecf763428849e57))
* **permissions:** assign groups and permissions to users, protect privileged users ([1696f17](https://github.com/NoiXdev/inventorix/commit/1696f17657c040ef0c2803f63782c2ca9b89da0f))
* **permissions:** enforce permissions on every route ([ce58d60](https://github.com/NoiXdev/inventorix/commit/ce58d60b6b79e92d39ddf58f651fa872d75449d7))
* **permissions:** gate abilities from the catalogue and share auth.can ([30ffeed](https://github.com/NoiXdev/inventorix/commit/30ffeed734e91d03cf98fd9db8eff17676c60aec))
* **permissions:** groups in the sidebar for superusers ([1d2ffa5](https://github.com/NoiXdev/inventorix/commit/1d2ffa52c66d9dd833711b0d35f59f3f250fcf4f))
* **permissions:** manage groups ([5545dd4](https://github.com/NoiXdev/inventorix/commit/5545dd4f3cd555bda3af57e4ca64fdd9ed4729cb))
* **permissions:** permission catalogue, groups and user permission map ([65d90d6](https://github.com/NoiXdev/inventorix/commit/65d90d62388870c8f0e1b09ae94820e377a2feb7))
* **permissions:** UI follows the user's permissions ([4bc2786](https://github.com/NoiXdev/inventorix/commit/4bc2786c84b26fa526a928b9f7b77684b8ac007e))
* **seeders:** seed manufacturers with their logos ([198f546](https://github.com/NoiXdev/inventorix/commit/198f5460c2d49f149184fc49d533cdde483fa18b))
* **self-service:** answer acceptances in the app ([77c7063](https://github.com/NoiXdev/inventorix/commit/77c70631255226909d94d3f94b9554729d05cc56))
* **self-service:** my items page ([3d1f473](https://github.com/NoiXdev/inventorix/commit/3d1f473d744d889c27ca8516190195c434308541))
* **status-labels:** status labels replace the asset state enum ([650a20b](https://github.com/NoiXdev/inventorix/commit/650a20b19420223d3b22b68665fad81ad47a1501))
* suppliers, and locations replacing places ([e77e30c](https://github.com/NoiXdev/inventorix/commit/e77e30c25ab4be0c4faddb4b4c9f1ccb5f67829e))
* **ui:** assets on brix ([78802ec](https://github.com/NoiXdev/inventorix/commit/78802ec41de1f7da740ee628a61e476f078fedd4))
* **ui:** brix foundation, shell, toasts and confirm ([76c44a8](https://github.com/NoiXdev/inventorix/commit/76c44a8edfb66b3529055b4944c4caa2294db304))
* **ui:** dashboard, self-service and public pages on brix; remove shadcn ([d8ae5a6](https://github.com/NoiXdev/inventorix/commit/d8ae5a63ecea6b97ae5da81d03db26e6105d858e))
* **ui:** data table on brix ([9e0a840](https://github.com/NoiXdev/inventorix/commit/9e0a8406482f033512ce1104fb192c7384967b09))
* **ui:** form fields on brix ([469070f](https://github.com/NoiXdev/inventorix/commit/469070f14c041f0f31bca2af5c5f09bc74aae26d))
* **ui:** FormCard component with header and content areas ([cae6d2f](https://github.com/NoiXdev/inventorix/commit/cae6d2f5cdb79a350158a6dfeffa24b6daf4b5a6))
* **ui:** master data, admin and reports on brix ([734d294](https://github.com/NoiXdev/inventorix/commit/734d294b4146a1ca9ccde848a0d95d3feffc5952))
* **ui:** one Users screen; PersonPicker becomes UserPicker ([4a3afb4](https://github.com/NoiXdev/inventorix/commit/4a3afb45b2abd1cc8f4640925be32dd9641998ff))
* **ui:** people and items on brix ([004db34](https://github.com/NoiXdev/inventorix/commit/004db343601e919eeaba6f86d7e76977ea1ae921))
* update packacke lock ([baba24e](https://github.com/NoiXdev/inventorix/commit/baba24e274dcb852e7d8856ce3afe583a7639598))
* **users:** enable login for several users at once ([78e13b1](https://github.com/NoiXdev/inventorix/commit/78e13b1b5f8cac5917159f34b2246f54fa94b951))
* **users:** offboarding page to check in or transfer everything a user holds ([73f1d03](https://github.com/NoiXdev/inventorix/commit/73f1d0398184c3ea81373646169f499d9aaa9b1b))
* **users:** profile fields (department, manager, location, employee number, dates) ([8479f93](https://github.com/NoiXdev/inventorix/commit/8479f93b558e0e8d1031a70c2b40642182f6e4ea))
* **users:** UserController absorbs the People CRUD ([cc581f9](https://github.com/NoiXdev/inventorix/commit/cc581f90d09491cace3ab49f50a7fa0171169027))


### Bug Fixes

* **acceptance:** review fixes ([5396298](https://github.com/NoiXdev/inventorix/commit/5396298bdc63097f82e19ed8648433407d2bfaa0))
* **accessories:** lock quantity edits and deletes, check in on location delete ([13b584c](https://github.com/NoiXdev/inventorix/commit/13b584cf6d9795bcc00349f342bcc5c78afe7e48))
* **assets:** bulk edit keeps checked-out assets consistent ([8b8ebca](https://github.com/NoiXdev/inventorix/commit/8b8ebcaa8fa698e639939fcafc3866a806942249))
* **audits:** review fixes ([061df27](https://github.com/NoiXdev/inventorix/commit/061df27a06ac7bd0914eb29f1d96f8cc55a27fc2))
* **build:** exclude test files from the Inertia page bundle ([c9a7025](https://github.com/NoiXdev/inventorix/commit/c9a70259c4cce39450a677ed04217b10da26bb29))
* close whole-branch review findings on the people->users merge ([0d9fcd0](https://github.com/NoiXdev/inventorix/commit/0d9fcd03b255088f4827138edae316a905491140))
* **components,kits:** review fixes ([c365673](https://github.com/NoiXdev/inventorix/commit/c365673a88612219d2c692a118340ac51e3c7a97))
* **components:** lock merged checkout rows ([b9afbc6](https://github.com/NoiXdev/inventorix/commit/b9afbc6e5b7c8dcb90f8c9f674d792607df8c8d2))
* **consumables:** review fixes ([edfb177](https://github.com/NoiXdev/inventorix/commit/edfb177b26eb724358d7111096609b97e63a0e42))
* **db:** creator() macro breaks Schema::create on MariaDB ([a7a568e](https://github.com/NoiXdev/inventorix/commit/a7a568e23aca3565a0e7aeef6f70c09da44a91fe))
* **db:** insert account-less users one row at a time to catch same-chunk email collisions ([0c976de](https://github.com/NoiXdev/inventorix/commit/0c976deb004f433f9182568b48256861a078c365))
* **db:** tolerate stray manufacturers columns from production ([1fd374c](https://github.com/NoiXdev/inventorix/commit/1fd374c3ed4da9132663709e0034e3c7911b981e))
* **i18n:** reload on locale change, German select placeholders, date picker format, printer errors ([4f67bc7](https://github.com/NoiXdev/inventorix/commit/4f67bc7a94bc065621de89cbaad3ac1398b597a3))
* **i18n:** translate history targets, localize report money and file sizes ([c1a7fc0](https://github.com/NoiXdev/inventorix/commit/c1a7fc09f9796a576779408230e114e668b1229e))
* **i18n:** validation attribute names for all form fields ([10129bc](https://github.com/NoiXdev/inventorix/commit/10129bca458c4a82358fbfbb735e1071e87ee712))
* **import:** accurate message when a child location row meets a root of the same name ([2a06efd](https://github.com/NoiXdev/inventorix/commit/2a06efdfdd9f638316a8428bef83ea7b5ef626da))
* **import:** final review fixes ([19394d0](https://github.com/NoiXdev/inventorix/commit/19394d0ac544795a382ca3f1c3afa5f74d8ba677))
* **import:** location re-import duplicates, scoped related lookups, parent preference ([cab92d4](https://github.com/NoiXdev/inventorix/commit/cab92d42725f32e3613ed169b14f83dab27b60b1))
* **import:** merge legacy asset columns, thousands grouping, NBSP trim, generic unexpected-error message ([751340e](https://github.com/NoiXdev/inventorix/commit/751340e6bce3557779938936ee812731a206681b))
* **import:** no thousands grouping after a leading zero; NBSP as thousands separator in decimals ([70cdd73](https://github.com/NoiXdev/inventorix/commit/70cdd73c0248013c20dc1ae4dc1fc85182ac00a3))
* **import:** re-check linked location paths and tighten path parsing ([91e43a2](https://github.com/NoiXdev/inventorix/commit/91e43a2af34efe6d6e9f9630108ed7d3a9438a51))
* **kits:** reject malformed line types ([768fa38](https://github.com/NoiXdev/inventorix/commit/768fa382f5d5949a94756dfcedb6b7bb4c8e81f1))
* **licenses:** name the license_seats index within MariaDB's 64 characters ([f3db4e6](https://github.com/NoiXdev/inventorix/commit/f3db4e69a2bccc7b07775b87a839532222303d3e))
* **licenses:** review fixes for the seat lifecycle and the product key ([aec715d](https://github.com/NoiXdev/inventorix/commit/aec715d29022f6341a6f17d82aee3c2bddca2e27))
* **maintenances:** final review fixes ([514e660](https://github.com/NoiXdev/inventorix/commit/514e66070e2478b577f15823b2cbb2288437ee6c))
* **maintenances:** review fixes for migration, dashboard link and complete ([d06031d](https://github.com/NoiXdev/inventorix/commit/d06031d04ee09574fa7ee6f2b90bb09c9ff6b422))
* **permissions:** final review fixes ([b06e842](https://github.com/NoiXdev/inventorix/commit/b06e8420ea69deefbdbf57f39eefe4b81b0851da))
* **permissions:** let read-only groups view consumables ([366242e](https://github.com/NoiXdev/inventorix/commit/366242ee9519559ca64ce425e33f26e806a74194))
* **permissions:** without admin, only manage users with fewer permissions ([6f2af01](https://github.com/NoiXdev/inventorix/commit/6f2af018ad3d201b3ca445de82e2f43d3cb84963))
* resolve Pint lint violations in merge-people-into-users tests ([120a253](https://github.com/NoiXdev/inventorix/commit/120a253d08eb378a546053a8d88db81d373e93fc))
* **self-service:** review fixes ([e02a928](https://github.com/NoiXdev/inventorix/commit/e02a928308abdb750c39c4fcfa96e9c7f996ae5f))
* **ui:** assets review fixes ([79f3ff7](https://github.com/NoiXdev/inventorix/commit/79f3ff751204a87a19b63eb8a485b33e601d10fa))
* **ui:** brix final review fixes ([3b48799](https://github.com/NoiXdev/inventorix/commit/3b487995215ceb31838f4bb49083a9e6bd2b23d8))
* **ui:** data table review fixes ([b0efc5e](https://github.com/NoiXdev/inventorix/commit/b0efc5ec51a685bc3c6e4c48e0d4e37d9858f0ef))
* **ui:** form field hints, English user-picker copy, stricter tests ([090c76d](https://github.com/NoiXdev/inventorix/commit/090c76d4db8f5ac55dc3ba7e7c880d548e54befd))
* **ui:** nav marks only the entry whose page the path is under ([4beecde](https://github.com/NoiXdev/inventorix/commit/4beecde8101491ad847e4f09ddaee2194305ee73))
* **ui:** people and items review fixes ([dc0d163](https://github.com/NoiXdev/inventorix/commit/dc0d163023f9ae443bc9d527821f799fb7e4c9a4))
* **ui:** review fixes for brix shell, toasts and confirm ([4519718](https://github.com/NoiXdev/inventorix/commit/4519718fcbbe887d474b3ec9c8b8d24c2993eb23))
* **users:** offboarding and departments review fixes ([49e63d8](https://github.com/NoiXdev/inventorix/commit/49e63d8dfaaf8dd08da1e7e32e637031ea19b148))
* **users:** quickStore must actually force login_enabled=false ([0ac7dc4](https://github.com/NoiXdev/inventorix/commit/0ac7dc47c58398036c9a513cb844bfbfca5dec37))

## [2.0.1](https://github.com/NoiXdev/inventorix/compare/v2.0.0...v2.0.1) (2026-10-21)


### Bug Fixes

* **docker:** refuse to build an image with PHP below 8.4.27 ([34d1643](https://github.com/NoiXdev/inventorix/commit/34d1643638b4cde73fb28e42192ef5ee4941c4bf))

## [2.0.0](https://github.com/NoiXdev/inventorix/compare/v1.4.0...v2.0.0) (2026-07-31)


### Features

* **assets:** use PersonPicker for the asset owner field ([8ebc4cf](https://github.com/NoiXdev/inventorix/commit/8ebc4cfcc82c885f7bf70a3b0af839ca58eca22c))
* **form:** add in-field "+" create action to PersonPicker ([1cc0b59](https://github.com/NoiXdev/inventorix/commit/1cc0b595a1bde50d3ce90f315dd0883c85a3de06))
* **form:** add PersonPicker with inline person creation dialog ([609a786](https://github.com/NoiXdev/inventorix/commit/609a7868f97274fd508421b399fa62b395714b75))
* **form:** add searchable ComboboxField with footer slot ([4326d42](https://github.com/NoiXdev/inventorix/commit/4326d42ffb7c73b5a6648a4b3ec8bd6383a81a62))
* **form:** suppress autofill by default unless autocomplete is explicit ([1e16282](https://github.com/NoiXdev/inventorix/commit/1e1628212b153b2651b574698b567ac3507b6ec3))
* **people:** add quick-store JSON endpoint for inline person creation ([cf83e21](https://github.com/NoiXdev/inventorix/commit/cf83e212cd12c5ccf5fee8177669dbe0c0db7a89))
* **users:** use PersonPicker with inline creation in the user form ([52853be](https://github.com/NoiXdev/inventorix/commit/52853be2e45a158dd8464bfc25cc88af857286c7))


### Bug Fixes

* **form:** keep ComboboxField aria-label in sync with selection, reset query on outside click ([4c93287](https://github.com/NoiXdev/inventorix/commit/4c93287565d4b123a43b50f7ee41b13c904a7a29))
* **form:** surface non-422 errors and close combobox on create in PersonPicker ([cf7b543](https://github.com/NoiXdev/inventorix/commit/cf7b543493c35b1f467509cb9fd80440eab49d67))

## [1.4.0](https://github.com/NoiXdev/inventorix/compare/v1.3.3...v1.4.0) (2026-07-08)


### Features

* **dashboard:** add latest documents and open incidents widgets ([bfc5995](https://github.com/NoiXdev/inventorix/commit/bfc599550cd244aee5f6a4b4afb640f817f42387))
* **dashboard:** add open action for documents widget ([dfc9782](https://github.com/NoiXdev/inventorix/commit/dfc97826d49718084386833f666ac03fd3988617))
* **dashboard:** add open action for incidents widget ([0ce4088](https://github.com/NoiXdev/inventorix/commit/0ce4088db2735e35ba6599e9ba3d5f76a0dc4c38))

## [1.3.3](https://github.com/NoiXdev/inventorix/compare/v1.3.2...v1.3.3) (2026-07-01)


### Bug Fixes

* **settings:** apply runtime settings on Livewire requests ([cd43611](https://github.com/NoiXdev/inventorix/commit/cd436117cd7f6374a7414c750ed4c478a29b40f6))

## [1.3.2](https://github.com/NoiXdev/inventorix/compare/v1.3.1...v1.3.2) (2026-07-01)


### Features

* **assets:** add serial number filter and global search ([6cf654f](https://github.com/NoiXdev/inventorix/commit/6cf654f6be157f0615390f6be96cad8b3466e9c7))

## [1.3.1](https://github.com/NoiXdev/inventorix/compare/v1.3.0...v1.3.1) (2026-06-30)


### Features

* **storage:** add league/flysystem-aws-s3-v3 for the S3 disk driver ([bf276af](https://github.com/NoiXdev/inventorix/commit/bf276af737616f2b081602508a452b91d174b2e4))

## [1.3.0](https://github.com/NoiXdev/inventorix/compare/v1.2.1...v1.3.0) (2026-06-30)


### Features

* adjust section size ([bd1009b](https://github.com/NoiXdev/inventorix/commit/bd1009bbcc017eef84071f86446632e952486d5f))
* **assets:** add asset importer with id/enum/date handling ([1552eb7](https://github.com/NoiXdev/inventorix/commit/1552eb782855fe0dfb1fe80fc73dd43cb102682d))
* **assets:** add CSV/XLSX export action ([9d90b59](https://github.com/NoiXdev/inventorix/commit/9d90b5965a2a260e360fe6f00329108bc5b818e3))
* **assets:** export dates as German d.m.Y without time component ([a6fcbfd](https://github.com/NoiXdev/inventorix/commit/a6fcbfdeedb5cbf9be471b22b3e732558d464c70))
* **assets:** resolve and auto-create asset owners on import ([3cfba23](https://github.com/NoiXdev/inventorix/commit/3cfba23f7bd82ee6f6ece86d02af3d0ca761c768))
* **assets:** resolve manufacturer, model and place on import ([f2c34c7](https://github.com/NoiXdev/inventorix/commit/f2c34c713cbd394693bd407ce2d8a2a1d7f7ddff))
* **assets:** sync tags on import and register import action ([2ee5d35](https://github.com/NoiXdev/inventorix/commit/2ee5d35365f1c8fd5edab981bd156adac96c0004))
* **attachments:** add attachments table, model, enum and factory ([0d565d1](https://github.com/NoiXdev/inventorix/commit/0d565d15b3826a157ea3e251832102a9fec5788e))
* **attachments:** add HasAttachments trait and wire to Asset ([70d7722](https://github.com/NoiXdev/inventorix/commit/70d7722f3c5e8ac66bebd85e883d6eb4e1eec1e0))
* **attachments:** Anhänge relation manager with upload, download, delete ([b4df577](https://github.com/NoiXdev/inventorix/commit/b4df577c4508952ffc0e53fc1f4b3f01c676f94c))
* **attachments:** observer for file cleanup and activity log ([117c16c](https://github.com/NoiXdev/inventorix/commit/117c16ceadc5eb6a0a95856ebdaac482ccec0634))
* **panel:** enable database notifications for import/export completion ([851040f](https://github.com/NoiXdev/inventorix/commit/851040f1e9a750db74cf8bd7e80b4849035e3eeb))
* **storage:** apply S3 settings to runtime config with local fallback ([f73c428](https://github.com/NoiXdev/inventorix/commit/f73c428e138105f4929d826788213fca158f5724))
* **storage:** Storage settings page with S3 config and connection test ([c6dea03](https://github.com/NoiXdev/inventorix/commit/c6dea03f4989f2ac4f4c95a5166c645b743b40c2))
* **storage:** StorageSettings class and migration ([f841843](https://github.com/NoiXdev/inventorix/commit/f84184342dfe8dccf2d238aed04909ed677f1554))
* **warranty:** add daily scan-expiries command + schedule ([e11d8e5](https://github.com/NoiXdev/inventorix/commit/e11d8e5524918208930d54a7c052b93bab0855bc))
* **warranty:** add grouped warranty expiry digest mailable + view ([3c32740](https://github.com/NoiXdev/inventorix/commit/3c3274033532d5977e69ec173827b435f8ff20e4))
* **warranty:** add soonest-expiring assets table widget ([1af5547](https://github.com/NoiXdev/inventorix/commit/1af5547668bffc0ac2ccbad7d6c21b252359e30d))
* **warranty:** add warranty notification settings page ([54a5be4](https://github.com/NoiXdev/inventorix/commit/54a5be4809258f14aa7b712fd3fa83b7098694b8))
* **warranty:** add warranty stats dashboard widget ([44134f6](https://github.com/NoiXdev/inventorix/commit/44134f6e4e0704a6130ba8eb378eca353cfb73f8))
* **warranty:** add warranty_notifications ledger model + table ([b6c3d48](https://github.com/NoiXdev/inventorix/commit/b6c3d486e041fa08449fc9248557753c2a175ff1))
* **warranty:** add WarrantyScanner milestone detection with ledger dedupe ([ea0ecac](https://github.com/NoiXdev/inventorix/commit/ea0ecacb3917d3d9c37c9c465ca79ed843528630))
* **warranty:** add WarrantySettings with seeded defaults ([fc5f8ab](https://github.com/NoiXdev/inventorix/commit/fc5f8ab88705d3ca138145633bfb93b1697f3564))


### Bug Fixes

* **assets:** german plurals, eager-load export relations, labels ([a3cc5fd](https://github.com/NoiXdev/inventorix/commit/a3cc5fd8a8a1e5bc6226e4977f92a2cfe8ee0222))
* **assets:** require asset_type on import, revert nullable hack ([66515a3](https://github.com/NoiXdev/inventorix/commit/66515a37e85b15b8bffa4f2dc6a823b7c049aff3))
* **attachments:** cascade-delete files on asset delete; per-file titles; safe size format ([c2d94ea](https://github.com/NoiXdev/inventorix/commit/c2d94ea8099e9b3b347b707ace4d297ccc75d9bf))
* **panel:** use uuidMorphs for notifications notifiable_id ([1460ade](https://github.com/NoiXdev/inventorix/commit/1460ade81b4994fd143e71029480bca4f92310d8))
* pint clenup ([0e52fa9](https://github.com/NoiXdev/inventorix/commit/0e52fa917c3288008295a5335d0569a0d2e27ce7))
* **storage:** connection test detects real failures (s3 disk throw=false) ([bcd8c51](https://github.com/NoiXdev/inventorix/commit/bcd8c514c325b1e2b99dbf22a2702934fa835f5b))

## [1.2.1](https://github.com/NoiXdev/inventorix/compare/v1.2.0...v1.2.1) (2026-06-12)


### Bug Fixes

* **auth:** hide Entra login button on MFA challenge step ([df36bd5](https://github.com/NoiXdev/inventorix/commit/df36bd559280ef5fa27e41d38e9eb7b6303007e2))

## [1.2.0](https://github.com/NoiXdev/inventorix/compare/v1.1.1...v1.2.0) (2026-06-10)


### Features

* adding multi factor and profile page in filament ([f04227e](https://github.com/NoiXdev/inventorix/commit/f04227ebc7f0880ea244aa70c5c4786b020c6f06))
* **auth:** add multi-factor settings to auth settings page ([849f1e3](https://github.com/NoiXdev/inventorix/commit/849f1e39288f96b1e82bbb7c789815193485c26b))
* **scanner:** add camera-error classifier with tests ([684fad9](https://github.com/NoiXdev/inventorix/commit/684fad99f109334f25d54071a38c1cfbdbb46065))
* **scanner:** add German camera-error messages ([2c91dd5](https://github.com/NoiXdev/inventorix/commit/2c91dd5b38bd395c636f8e005c30b66bfa502bc4))
* **scanner:** add inline error element and message data attributes ([ba6adf3](https://github.com/NoiXdev/inventorix/commit/ba6adf3134938837694f0e9215e36e5408973075))
* **scanner:** show inline message on camera permission/availability errors ([756e3ad](https://github.com/NoiXdev/inventorix/commit/756e3ad4e688c0e836a3aea54549ed5f5333d350))
* setting correct auth config for multi factor auth ([1e9a0bf](https://github.com/NoiXdev/inventorix/commit/1e9a0bf4dc42c28450268529dae3b348b863c17e))

## [1.1.1](https://github.com/NoiXdev/inventorix/compare/v1.1.0...v1.1.1) (2026-06-10)


### Features

* **auth:** add Authentication settings page ([8ce7ad5](https://github.com/NoiXdev/inventorix/commit/8ce7ad52e1936988348754f6ccebadeafaf7969b))
* **auth:** add Authentication settings translations ([4cb9ecd](https://github.com/NoiXdev/inventorix/commit/4cb9ecdbb7dc2e0d9c127ca9affe76e2f19fd1ed))
* **auth:** add AuthSettings with Microsoft Azure fields ([3f2dc38](https://github.com/NoiXdev/inventorix/commit/3f2dc386e45caed9676d221c52a67b5624aa9f9c))
* **auth:** apply Microsoft Azure settings to runtime config ([bbefc2d](https://github.com/NoiXdev/inventorix/commit/bbefc2d279e30e740b33649c98e841461c2cfff5))
* **auth:** drive Microsoft Azure routes from DB settings ([3b2a0cb](https://github.com/NoiXdev/inventorix/commit/3b2a0cbd8acc1d9239bc230a4df48fe2afa177ab))
* **auth:** require Microsoft credentials when SSO is enabled ([faaf6f2](https://github.com/NoiXdev/inventorix/commit/faaf6f244fc84df35b49cf6b40e9c6ac5d2b5d4c))


### Bug Fixes

* navigation sort for settings cluster ([b3b9836](https://github.com/NoiXdev/inventorix/commit/b3b983687f84ef7cbd3636e16a3f823df3fa84f6))

## [1.1.0](https://github.com/NoiXdev/inventorix/compare/v1.0.2...v1.1.0) (2026-06-10)


### Features

* add General settings page to Settings cluster ([43efe1c](https://github.com/NoiXdev/inventorix/commit/43efe1c548e45efc1f7f0de402ad154210a1d73c))
* add GeneralSettings with app_name ([fddb119](https://github.com/NoiXdev/inventorix/commit/fddb1194ec00ed6832cb4def3cb22bd2db58c746))
* add Mail settings page with driver picker and masked secrets ([6eb9a2c](https://github.com/NoiXdev/inventorix/commit/6eb9a2c8acbe39550576f68b8a42c93c25aaee02))
* add MailSettings settings class ([1da87b9](https://github.com/NoiXdev/inventorix/commit/1da87b92f413f5d4cadce437023344cd46e65dd6))
* add postal mailer ([13d8a7e](https://github.com/NoiXdev/inventorix/commit/13d8a7eb5434ef98e593d3a9cedf0654c0bc2fdd))
* add send-test-email action to Mail settings page ([b25f81d](https://github.com/NoiXdev/inventorix/commit/b25f81d241c5e04198742903d26dd8a076c7e343))
* add Settings cluster to app panel ([41019a4](https://github.com/NoiXdev/inventorix/commit/41019a4316bb5be7f001c07b7382368595df28a0))
* apply DB mail/general settings to runtime config ([e841569](https://github.com/NoiXdev/inventorix/commit/e841569b0ce5124f6ff1790d70bf12ddfef192bb))
* apply runtime mail settings before each queued job ([c29a8b2](https://github.com/NoiXdev/inventorix/commit/c29a8b261c018d801ef9d9f43f37ce94422bd958))
* apply runtime mail settings on each panel request ([ef22078](https://github.com/NoiXdev/inventorix/commit/ef2207800e2b2e53105bdf0f788d9855b8d3e537))
* **evaluation:** add aging/replacement report ([72f9d79](https://github.com/NoiXdev/inventorix/commit/72f9d793ff3575b56cdca24c4a9fc65e7da1a283))
* **evaluation:** add asset value report with aggregated and detailed modes ([cebd681](https://github.com/NoiXdev/inventorix/commit/cebd681bd8f8cdfb3f6189dfa1bdaacbc61c81e6))
* **evaluation:** add assets-per-employee report with PDF and export ([3407323](https://github.com/NoiXdev/inventorix/commit/3407323af3e66c643d9b05663711b1f54842b2e2))
* **evaluation:** add BaseReportPage abstract with table, PDF and export wiring ([d11e25e](https://github.com/NoiXdev/inventorix/commit/d11e25e094f5447d1af1b18a16960684c0045fb1))
* **evaluation:** add guarantee status report ([de7184e](https://github.com/NoiXdev/inventorix/commit/de7184e582be5162e93bb6a94d5dfc23e5762c52))
* **evaluation:** add handover history report ([5784a49](https://github.com/NoiXdev/inventorix/commit/5784a49a88689263df4fc44bd21324297fbd2460))
* **evaluation:** add inventory by location report ([a05d9e4](https://github.com/NoiXdev/inventorix/commit/a05d9e4996a950ee3b7c8a1c3f78dcf7dbbc4979))
* **evaluation:** add repair/incident history report ([362a170](https://github.com/NoiXdev/inventorix/commit/362a1703386660df551b8e3403dc2860e8d73255))
* **evaluation:** add ReportColumn value object ([5f63804](https://github.com/NoiXdev/inventorix/commit/5f638047aff14f41285bfcf68cb96ecb2d8325e1))
* **evaluation:** add ReportExportService for CSV/XLSX downloads ([d5e2f62](https://github.com/NoiXdev/inventorix/commit/d5e2f62314627ca05beac2874abe127212da14be))
* **evaluation:** add shared report page and PDF layout views ([ee9c43a](https://github.com/NoiXdev/inventorix/commit/ee9c43af3d3f737aca018e801b26736fc1abf384))
* **evaluation:** add state overview report ([124fc54](https://github.com/NoiXdev/inventorix/commit/124fc542bf5f1a26217723345f82d0b80b568cc8))
* **evaluation:** add table pagination toggle and column summaries to BaseReportPage ([b80ec36](https://github.com/NoiXdev/inventorix/commit/b80ec3612f9d5a3843ae5f04ed9eb549e200aa8b))
* **evaluation:** group assets-per-employee PDF one page per employee ([b372c9e](https://github.com/NoiXdev/inventorix/commit/b372c9ec4bd698693292646ca171f56e7d6469ba))
* **evaluation:** render report cards on Evaluation index ([7702d22](https://github.com/NoiXdev/inventorix/commit/7702d220071536e9fc927ea24fdae5ba591665e2))
* seed mail settings from env ([6e2a734](https://github.com/NoiXdev/inventorix/commit/6e2a734866524f8f0a0d4a8833ff94cbe6890a9e))
* translate Settings cluster and pages (de) ([e171a56](https://github.com/NoiXdev/inventorix/commit/e171a56d60f6b8ff90b85d647e04235c64f59465))
* **translations:** add missing user translation ([24cefbd](https://github.com/NoiXdev/inventorix/commit/24cefbd348d395a2969cab59e9e57e06437d3553))


### Bug Fixes

* **evaluation:** handle null group key in aggregation report tables ([42d6a4c](https://github.com/NoiXdev/inventorix/commit/42d6a4c72ce389c939c907e18fe9c312cca7cbbe))
* render TestMail as markdown so mail components resolve ([3a22fcb](https://github.com/NoiXdev/inventorix/commit/3a22fcbafc2533af91cae7b20d3c1d24450bdd4c))
* **scanner:** fix scanner and adding tests ([f6210e9](https://github.com/NoiXdev/inventorix/commit/f6210e9bf620ca8cfe6a53fd73354c048a141c49))
* suppress duplicate save toast and cover test-email failure path ([24f2d8f](https://github.com/NoiXdev/inventorix/commit/24f2d8f2edce13276ca9484e6d4a89ed232439bd))
* use valid SMTP scheme values (smtp/smtps) instead of tls/ssl ([526cdd0](https://github.com/NoiXdev/inventorix/commit/526cdd033cb82311b0f155a9f21f0ba803dc1692))

## [1.0.2](https://github.com/NoiXdev/inventorix/compare/v1.0.1...v1.0.2) (2026-06-09)


### Bug Fixes

* force ssl and fix proxies ([120ce7f](https://github.com/NoiXdev/inventorix/commit/120ce7fc95fad67acb8a0f150c2876020a8dc2e1))

## [1.0.1](https://github.com/NoiXdev/inventorix/compare/v1.0.0...v1.0.1) (2026-06-09)


### Features

* adding redirect from / to /app ([c7c10d3](https://github.com/NoiXdev/inventorix/commit/c7c10d34fce0e2f92ea3197856529d0606aeff01))
* adding redirect from / to /app ([367df4a](https://github.com/NoiXdev/inventorix/commit/367df4a78b04dda8b9243b5d40b9edaede0bb7fb))


### Bug Fixes

* addding filament/livewire assets publish ([e8524ed](https://github.com/NoiXdev/inventorix/commit/e8524ed69482cbe164a343846a98380e1c0c2f8a))
* **release:** make version single-sourced so it never drifts ([f69f2e6](https://github.com/NoiXdev/inventorix/commit/f69f2e64a663cba9dbf06696a252540673ccbee6))

## [1.0.0](https://github.com/NoiXdev/inventorix/compare/053225ce9019a3a177466eb4d5218ea14496e8ed...v1.0.0) (2026-05-26)


### Features

* initial public release ([053225c](https://github.com/NoiXdev/inventorix/commit/053225ce9019a3a177466eb4d5218ea14496e8ed))

