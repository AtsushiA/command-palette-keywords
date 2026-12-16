# NExT Command Palette Keywords

[![Try in WordPress Playground](https://img.shields.io/badge/Try%20in-WordPress%20Playground-3858e9?logo=wordpress)](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/AtsushiA/command-palette-keywords/main/blueprint.json)

WordPress のコマンドパレットにキーワード検索機能を追加するプラグインです。

## 機能

- コマンドパレット（Cmd/Ctrl + K）でキーワード検索が可能になります
- 日本語と英語のキーワードをサポート
- WordPress の標準メニュー項目にキーワードを自動的に追加
- 既存のキーワードと新規キーワードをマージして検索精度を向上
- コマンド名とラベルの両方からインテリジェントにマッチング

## インストール

1. WordPress 管理画面にログイン
2. 「プラグイン」→「インストール済みプラグイン」に移動
3. 「NExT Command Palette Keywords」を探して「有効化」をクリック

## 使い方

1. 管理画面で `Cmd + K` (Mac) または `Ctrl + K` (Windows/Linux) を押す
2. コマンドパレットが開きます
3. キーワードで検索できます

### キーワード検索の例

- **「blog」** → 投稿一覧が表示
- **「画像」** → メディアライブラリが表示
- **「design」** → テーマ設定が表示
- **「プラグイン」** → プラグイン管理が表示
- **「設定」** → 各種設定画面が表示

## サポートされているキーワード

### ダッシュボード
- home, dashboard, ホーム, ダッシュボード
- updates, upgrade, 更新, アップデート

### 投稿
- posts, blog, articles, 投稿, ブログ, 記事
- new post, write, create, 新規投稿, 作成
- categories, カテゴリー
- tags, タグ

### メディア
- media, images, files, メディア, 画像, ファイル
- upload, アップロード

### ページ
- pages, ページ
- new page, 新規ページ

### コメント
- comments, コメント

### 外観
- themes, appearance, design, テーマ, 外観, デザイン
- install themes, add themes, テーマを追加
- site editor, editor, fse, サイトエディター, エディター
- fonts, typography, font library, フォント
- customizer, customize, カスタマイズ
- widgets, ウィジェット
- menus, navigation, メニュー, ナビゲーション
- editor, code, エディター, コード

### プラグイン
- plugins, extensions, プラグイン, 拡張機能
- install plugins, add plugins, プラグインを追加
- plugin editor, プラグインエディター

### ユーザー
- users, members, ユーザー, メンバー
- new user, add user, 新規ユーザー
- profile, account, プロフィール, アカウント

### ツール
- tools, ツール
- import, インポート
- export, エクスポート
- health, status, サイトヘルス, 状態
- privacy, gdpr, プライバシー
- erase personal data, privacy, gdpr, 個人データの消去, プライバシー

### 設定
- settings, general, config, 設定, 一般
- connectors, integrations, ai, コネクタ, 連携
- writing, 投稿設定
- reading, 表示設定
- discussion, comments, ディスカッション
- media settings, メディア設定
- permalinks, urls, パーマリンク
- privacy, プライバシー

## カスタマイズ

キーワードマッピングを追加・変更するには、`cpk_keyword_mappings` フィルターを使用してください。テーマの `functions.php` や自作プラグインに記述すれば、このプラグインを更新しても変更が消えません。

```php
add_filter(
	'cpk_keyword_mappings',
	function ( $mappings ) {
		// 既存の画面にキーワードを追加。
		$mappings['upload.php'][] = '写真';

		// 新しい画面を追加（キーは .php を含む管理メニューのスラッグ）。
		$mappings['edit.php?post_type=product'] = array( 'shop', '商品' );

		return $mappings;
	}
);
```

## 技術詳細

- WordPress 7.0+ / PHP 8.3+ が必要
- `wp.commands` パッケージを使用
- コアファイルを変更せずにフック経由で機能を拡張

### アーキテクチャ

1. **PHP側（command-palette-keywords.php）**
   - キーワードマッピングを定義
   - JavaScriptにデータを渡す

2. **JavaScript側（assets/command-keywords.js）**
   - WordPress コマンドストアを監視
   - 登録済みコマンドを自動検出
   - 以下の方法でキーワードをマッチング：
     - コマンド名からの直接マッチング（`.php` ファイル名）
     - `core/` プレフィックス付きコマンド名のパターンマッチング
     - コマンドラベルからのコンテンツマッチング（英数字のキーワードは単語単位、日本語は部分一致）
   - 既存キーワードと新規キーワードをマージして再登録
   - デバッグ情報は既定ではコンソールに出力しない

### デバッグ

デバッグログは既定では出力されません。開発環境で `assets/command-keywords.js` の `const DEBUG = false;` を `true` に変更すると、ブラウザの開発者ツール（F12）のConsoleタブに以下の情報が表示されます：
- 処理されたコマンド数
- 各コマンドに追加されたキーワード
- マッチング方法（url-match, name-pattern, label-match）

```
Command Palette Keywords: Processing 50 commands
Adding keywords to "Go to: Tools > Site Health" (tools.php-site-health.php): ["health", "status", "サイトヘルス", "状態"] [url-match]
```

## 開発

必要なもの: Node.js 20+、PHP 8.3+、Composer、Docker（wp-env 用）

```bash
npm install
composer install
touch debug.log db.sql   # wp-env の mappings 用（初回のみ）
npx wp-env start         # 開発: http://localhost:8888 / テスト: http://localhost:8889（admin / password）
```

| コマンド | 内容 |
|---|---|
| `composer run phpcs` / `composer run phpcbf` | コーディング規約チェック / 自動修正 |
| `vendor/bin/phpunit --testsuite unit` | Unit テスト（WordPress 不要） |
| `npx wp-env run tests-cli --env-cwd=wp-content/plugins/command-palette-keywords vendor/bin/phpunit --testsuite integration --bootstrap=tests/phpunit/bootstrap.php` | Integration テスト（Unit とは bootstrap が異なるため別々に実行） |
| `npm run test:js` | JS のキーワードマッチングの単体テスト（WordPress 不要） |
| `npx playwright install chromium && npm run test:e2e` | E2E テスト（wp-env 起動後） |

- コミット時に husky + lint-staged でステージした PHP ファイルに phpcs が走ります
- GitHub Actions で phpcs / JS 単体テスト / PHPUnit（WP 最新3メジャー × PHP 8.3〜8.5）/ Plugin Check / E2E を実行します
- `1.2.3` 形式のタグを push すると、プラグイン zip を添付した GitHub Release が作成されます

## バージョン

### 1.2.0
- 「Email」「Maintenance」などのメニューに無関係なキーワード（`ai` 等）が付く問題を修正（英数字のキーワードを単語単位の一致に変更）
- キーワードマッピングを変更できる `cpk_keyword_mappings` フィルターを追加
- JS のキーワードマッチングの単体テストを追加
- README のデバッグ手順・動作要件・キーワード一覧を実装に合わせて修正

### 1.1.0
- 動作要件を WordPress 7.0 以上 / PHP 8.3 以上に変更
- キーワードマッピングを `cpk_get_keyword_mappings()` 関数に切り出し、WordPress コーディング規約に準拠
- 開発環境（wp-env）、phpcs、PHPUnit、E2E テスト、GitHub Actions による CI とリリース自動化を追加

### 1.0.3
- WordPress 7.2 のコマンドパレットにおけるサブメニュー項目（`<親>-<子>` 形式）のキーワードマッチングを修正
- `post_type` 等のクエリパラメータによる誤マッチ（固定ページが投稿キーワードに一致する問題）を修正
- WordPress 7.2 標準メニュー項目（更新、サイトエディター、フォント、テーマ追加、個人データの消去、コネクタ）のキーワードを追加

### 1.0.2
- プラグイン名を「NExT Command Palette Keywords」に変更
- WordPress 言語パックサポートを追加（日本語翻訳）
- 管理画面コンソールの過剰なログ出力を修正

### 1.0.1
- キーワードマッチングロジックを改善
- 既存キーワードとの統合機能を追加
- `core/` プレフィックス付きコマンドへの対応
- デバッグログ機能を追加

### 1.0.0
- 初回リリース

## トラブルシューティング

### キーワードで検索できない場合

1. ページをリロードして再試行
2. ブラウザの開発者ツール（F12）のConsoleタブにエラーが出ていないか確認
3. Consoleタブで次を実行し、該当するコマンドの `keywords` にキーワードが追加されているか確認

   ```js
   wp.data.select( 'core/commands' ).getCommands().map( ( c ) => [ c.name, c.label, c.keywords ] )
   ```

### 期待通りに動作しない場合

- WordPress 7.0 以上 / PHP 8.3 以上を使用していることを確認
- プラグインが有効化されていることを確認
- ブラウザのキャッシュをクリア
- 他のプラグインとの競合がないか確認

## 作者

NExT-Season (created by Claude Code)
- Website: https://next-season.net/

## ライセンス

GPL2+
