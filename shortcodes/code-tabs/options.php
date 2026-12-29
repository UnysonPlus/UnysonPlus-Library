<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$slider = function ( $label, $desc, $value, $min, $max, $step ) {
	return array( 'type' => 'slider', 'label' => $label, 'desc' => $desc, 'value' => $value, 'properties' => array( 'min' => $min, 'max' => $max, 'step' => $step ) );
};
$switch = function ( $label, $desc, $value ) {
	return array(
		'type'         => 'switch',
		'label'        => $label,
		'desc'         => $desc,
		'value'        => $value,
		'left-choice'  => array( 'value' => 'no', 'label' => __( 'No', 'fw' ) ),
		'right-choice' => array( 'value' => 'yes', 'label' => __( 'Yes', 'fw' ) ),
	);
};
$colour = function ( $label, $desc, $value = '' ) {
	return array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$text = function ( $label, $desc = '', $value = '' ) {
	return array( 'type' => 'text', 'label' => $label, 'desc' => $desc, 'value' => $value );
};

$langs = array(
	'js'     => 'JavaScript',
	'ts'     => 'TypeScript',
	'python' => 'Python',
	'go'     => 'Go',
	'ruby'   => 'Ruby',
	'php'    => 'PHP',
	'java'   => 'Java',
	'csharp' => 'C#',
	'rust'   => 'Rust',
	'swift'  => 'Swift',
	'kotlin' => 'Kotlin',
	'bash'   => __( 'Shell / terminal', 'fw' ),
	'json'   => 'JSON',
	'yaml'   => 'YAML',
	'html'   => 'HTML',
	'css'    => 'CSS',
	'sql'    => 'SQL',
	'plain'  => __( 'Plain text (no colours)', 'fw' ),
);

$options = array(
	'tab_code' => array(
		'type'    => 'tab',
		'title'   => __( 'Code', 'fw' ),
		'options' => array(
			'tabs'   => array(
				'type'          => 'addable-popup',
				'label'         => __( 'Tabs', 'fw' ),
				'popup-title'   => __( 'Add / Edit Tab', 'fw' ),
				'size'          => 'medium',
				'desc'          => __( 'One tab a language (or a step: Install, Set up, Use). With one tab, no tab row shows.', 'fw' ),
				'template'      => '{{- label || lang }}{{ if ( file ) { }}  ·  {{- file }}{{ } }}',
				'value'         => array(
					array( 'label' => 'JavaScript', 'lang' => 'js', 'file' => 'checkout.js', 'code' => "import { flags } from \"your-sdk\";\n\n// show the new checkout to the people it is on for\nif (flags.on(\"new-checkout\", user)) {\n  renderCheckout({ steps: 2 });\n}" ),
					array( 'label' => 'Python', 'lang' => 'python', 'file' => 'checkout.py', 'code' => "from your_sdk import flags\n\n# show the new checkout to the people it is on for\nif flags.on(\"new-checkout\", user):\n    render_checkout(steps=2)" ),
					array( 'label' => 'Go', 'lang' => 'go', 'file' => 'checkout.go', 'code' => "// show the new checkout to the people it is on for\nif flags.On(\"new-checkout\", user) {\n    RenderCheckout(2)\n}" ),
				),
				'popup-options' => array(
					'label' => array(
						'type'  => 'text',
						'label' => __( 'Tab name', 'fw' ),
						'desc'  => __( 'Blank uses the language name.', 'fw' ),
					),
					'lang'  => array(
						'type'    => 'select',
						'label'   => __( 'Language', 'fw' ),
						'desc'    => __( 'Sets the colours of keywords, text in quotes, comments and numbers.', 'fw' ),
						'value'   => 'js',
						'choices' => $langs,
					),
					'file'  => array(
						'type'  => 'text',
						'label' => __( 'File name', 'fw' ),
						'desc'  => __( 'Optional. Shown in the window\'s title bar, e.g. checkout.js.', 'fw' ),
					),
					'code'  => array(
						'type'  => 'textarea',
						'label' => __( 'Code', 'fw' ),
						'desc'  => __( 'Shown exactly as written, indents included (use spaces). It is text, never run.', 'fw' ),
					),
				),
			),
			'typing' => array(
				'type'    => 'select',
				'label'   => __( 'Typing', 'fw' ),
				'value'   => 'view',
				'choices' => array(
					'view' => __( 'Type when it comes into view, and again when a tab is picked', 'fw' ),
					'tabs' => __( 'Show the first tab at once; type when a tab is picked', 'fw' ),
					'off'  => __( 'Never type: show the code at once', 'fw' ),
				),
			),
			'speed'  => $slider( __( 'Typing speed', 'fw' ), __( 'Characters a second.', 'fw' ), 90, 20, 400, 10 ),
			'cycle'  => $switch( __( 'Cycle through the tabs', 'fw' ), __( 'Moves to the next tab by itself after each one is typed, until the visitor picks a tab. Pauses while off screen.', 'fw' ), 'no' ),
			'hold'   => $slider( __( 'Hold each tab', 'fw' ), __( 'With the cycle: seconds a finished tab stays before the next.', 'fw' ), 3, 1, 12, 0.5 ),
			'copy'   => $switch( __( 'Copy button', 'fw' ), __( 'Copies the open tab\'s code.', 'fw' ), 'yes' ),
			'copied' => $text( __( 'Copied message', 'fw' ), '', __( 'Copied', 'fw' ) ),
			'aria'   => $text( __( 'Name for screen readers', 'fw' ), __( 'Names the tab row, e.g. "Code examples". Blank = "Language".', 'fw' ) ),
		),
	),
	'tab_look' => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'theme'      => array(
				'type'    => 'select',
				'label'   => __( 'Theme', 'fw' ),
				'value'   => 'dark',
				'choices' => array(
					'dark'  => __( 'Dark', 'fw' ),
					'light' => __( 'Light', 'fw' ),
				),
			),
			'chrome'     => array(
				'type'    => 'select',
				'label'   => __( 'Window', 'fw' ),
				'value'   => 'dots',
				'choices' => array(
					'dots'  => __( 'Title bar with three dots', 'fw' ),
					'plain' => __( 'Title bar without dots', 'fw' ),
					'none'  => __( 'No title bar (tabs sit on top of the code)', 'fw' ),
				),
			),
			'numbers'    => $switch( __( 'Line numbers', 'fw' ), '', 'no' ),
			'caret'      => $switch( __( 'Blinking caret', 'fw' ), __( 'Keeps the typing caret blinking at the end once the code is typed.', 'fw' ), 'yes' ),
			'font_size'  => $slider( __( 'Code size', 'fw' ), __( 'In pixels. Phones use 1 px less.', 'fw' ), 14, 11, 22, 1 ),
			'radius'     => $slider( __( 'Corner rounding', 'fw' ), __( 'In pixels.', 'fw' ), 12, 0, 32, 1 ),
			'min_lines'  => $slider( __( 'Least height in lines', 'fw' ), __( 'The window is as tall as its longest tab, and at least this.', 'fw' ), 4, 1, 40, 1 ),
			'max_height' => $slider( __( 'Most height', 'fw' ), __( 'In pixels; longer code scrolls inside. 0 = no limit.', 'fw' ), 0, 0, 1200, 20 ),
			'bg'         => $colour( __( 'Background', 'fw' ), __( 'Empty = the theme\'s own (near-black or near-white).', 'fw' ) ),
			'text'       => $colour( __( 'Code colour', 'fw' ), __( 'Empty = the theme\'s own.', 'fw' ) ),
			'accent'     => $colour( __( 'Accent', 'fw' ), __( 'The open tab, the caret and the keywords. Empty = the site\'s accent colour.', 'fw' ) ),
			'shadow'     => $switch( __( 'Shadow', 'fw' ), '', 'yes' ),
		),
	),
);
