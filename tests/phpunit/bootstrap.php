<?php
/**
 * PHPUnit bootstrap file for Integration tests.
 *
 * @package CommandPaletteKeywords
 */

require_once dirname( __DIR__, 2 ) . '/vendor/autoload.php';

$cpk_tests_dir = getenv( 'WP_TESTS_DIR' );
if ( ! $cpk_tests_dir ) {
	$cpk_tests_dir = rtrim( sys_get_temp_dir(), '/\\' ) . '/wordpress-tests-lib';
}

// Make the Yoast PHPUnit Polyfills available to the WP test suite.
if ( ! defined( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH' ) ) {
	define( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH', dirname( __DIR__, 2 ) . '/vendor/yoast/phpunit-polyfills' );
}

require $cpk_tests_dir . '/includes/functions.php';

/**
 * Load the plugin under test.
 */
function _manually_load_plugin() {
	require dirname( __DIR__, 2 ) . '/command-palette-keywords.php';
}
tests_add_filter( 'muplugins_loaded', '_manually_load_plugin' );

require $cpk_tests_dir . '/includes/bootstrap.php';
