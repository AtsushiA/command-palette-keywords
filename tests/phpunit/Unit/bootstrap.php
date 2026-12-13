<?php
/**
 * PHPUnit bootstrap file for Unit tests (WordPress is not loaded).
 *
 * @package CommandPaletteKeywords
 */

require_once dirname( __DIR__, 3 ) . '/vendor/autoload.php';

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', '/tmp/wordpress/' );
}
