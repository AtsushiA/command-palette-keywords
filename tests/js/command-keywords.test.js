/**
 * Unit tests for the keyword matching in assets/command-keywords.js.
 *
 * The script is run as-is in a sandbox with a minimal wp.data stub.
 */
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const vm = require( 'node:vm' );

const source = fs.readFileSync(
	path.join( __dirname, '../../assets/command-keywords.js' ),
	'utf8'
);

const mappings = {
	'edit.php': [ 'posts', '投稿' ],
	'post-new.php': [ 'new post' ],
	'edit.php?post_type=page': [ 'pages', 'ページ' ],
	'customize.php': [ 'customize' ],
	'theme-editor.php': [ 'editor', 'code' ],
	'options-connectors.php': [ 'connectors', 'ai' ],
	'special.php': [ 'c++', 'a.b' ],
};

/**
 * Run the script against a single command and return its resulting keywords.
 */
function getKeywords( command ) {
	const commands = { [ command.name ]: command };
	const store = {
		getCommands: ( contextual = false ) =>
			contextual ? [] : Object.values( commands ),
	};
	const timers = [];
	const window = {
		location: { origin: 'http://localhost' },
		commandPaletteKeywords: { mappings },
	};

	vm.runInNewContext( source, {
		URL,
		URLSearchParams,
		console,
		window,
		document: { readyState: 'complete' },
		setTimeout: ( callback ) => timers.push( callback ),
		clearTimeout: () => {},
		wp: {
			hooks: {},
			data: {
				subscribe: () => {},
				select: () => store,
				dispatch: () => ( {
					registerCommand: ( config ) => {
						commands[ config.name ] = config;
					},
				} ),
			},
		},
	} );
	timers.forEach( ( callback ) => callback() );

	// Copy into this realm so that deepEqual can compare prototypes.
	return Array.from( commands[ command.name ].keywords ?? [] );
}

test( 'matches core menu commands by slug', () => {
	const cases = [
		[ 'edit.php', 'edit.php' ],
		[ 'edit.php-post-new.php', 'post-new.php' ],
		[ 'edit.php?post_type=page', 'edit.php?post_type=page' ],
		[ 'themes.php-customize.php?return=%2Fwp-admin%2F', 'customize.php' ],
	];
	for ( const [ name, key ] of cases ) {
		assert.deepEqual( getKeywords( { name, label: 'X' } ), mappings[ key ], name );
	}
} );

test( 'does not match ASCII keywords inside other words', () => {
	for ( const label of [
		'Go to: WP Mail SMTP',
		'Go to: Email Log',
		'Go to: Maintenance',
		'Go to: QR Codes',
	] ) {
		assert.deepEqual( getKeywords( { name: 'my-plugin', label } ), [], label );
	}
} );

test( 'matches ASCII keywords as whole words, ignoring case', () => {
	for ( const label of [ 'Go to: AI', 'Go to: AI Tools', 'Go to: My-AI', 'AI設定' ] ) {
		assert.deepEqual(
			getKeywords( { name: 'my-plugin', label } ),
			mappings[ 'options-connectors.php' ],
			label
		);
	}
} );

test( 'matches Japanese keywords anywhere in the label', () => {
	assert.deepEqual(
		getKeywords( { name: 'my-plugin', label: '移動: 固定ページ一覧' } ),
		mappings[ 'edit.php?post_type=page' ]
	);
} );

test( 'treats regular expression characters in keywords literally', () => {
	assert.deepEqual(
		getKeywords( { name: 'my-plugin', label: 'Learn C++ now' } ),
		mappings[ 'special.php' ]
	);
	assert.deepEqual( getKeywords( { name: 'my-plugin', label: 'axb' } ), [] );
} );

test( 'keeps existing keywords when merging', () => {
	assert.deepEqual(
		getKeywords( { name: 'edit.php', label: 'Posts', keywords: [ 'own', 'posts' ] } ),
		[ 'own', 'posts', '投稿' ]
	);
} );
