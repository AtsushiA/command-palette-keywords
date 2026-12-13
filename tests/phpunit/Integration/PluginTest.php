<?php
/**
 * Integration tests running inside WordPress.
 *
 * @package CommandPaletteKeywords
 */

namespace CommandPaletteKeywords\Tests\Integration;

use WP_UnitTestCase;

class PluginTest extends WP_UnitTestCase {

	public function tear_down() {
		wp_dequeue_script( 'command-palette-keywords' );
		wp_deregister_script( 'command-palette-keywords' );
		set_current_screen( 'front' );
		parent::tear_down();
	}

	public function test_hooks_are_registered(): void {
		$this->assertSame( 10, has_action( 'plugins_loaded', 'cpk_load_textdomain' ) );
		$this->assertSame( 100, has_action( 'admin_enqueue_scripts', 'cpk_enqueue_command_keywords' ) );
	}

	public function test_script_is_not_enqueued_on_front_end(): void {
		cpk_enqueue_command_keywords();

		$this->assertFalse( wp_script_is( 'command-palette-keywords', 'enqueued' ) );
	}

	public function test_script_and_mappings_are_enqueued_in_admin(): void {
		set_current_screen( 'dashboard' );

		cpk_enqueue_command_keywords();

		$this->assertTrue( wp_script_is( 'command-palette-keywords', 'enqueued' ) );

		$script = wp_scripts()->registered['command-palette-keywords'];
		$this->assertContains( 'wp-commands', $script->deps );
		$this->assertStringContainsString( 'var commandPaletteKeywords', (string) wp_scripts()->get_data( 'command-palette-keywords', 'data' ) );
		$this->assertStringContainsString( 'plugins.php', (string) wp_scripts()->get_data( 'command-palette-keywords', 'data' ) );
	}
}
