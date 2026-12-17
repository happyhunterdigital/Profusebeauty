<?php
/**
 * Plugin Name: Smart Marketing Engine Bridge (WordPress/WooCommerce)
 * Description: Forwards WooCommerce checkout/order events to the platform-agnostic Smart Marketing Engine and provides a [pme_form] shortcode. Consent-aware: checkout tracking only sends an email address when the shopper entered one and (if the site uses HHConsent) consent was granted.
 * Version:     0.1.0
 * Author:      happyhunterdigital
 *
 * CONFIG (wp-config.php, above "That's all, stop editing"):
 *   define( 'PME_BASE_URL', 'https://engine.example.com' );
 *   define( 'PME_SITE_KEY', 'pk_...' );   // matches SITE_KEY on the engine
 * Or use the Settings > PME Bridge screen.
 *
 * EVENTS SENT (same names as Klaviyo):
 *   Started Checkout (browser, on first checkout interaction, email only if entered)
 *   Placed Order, Ordered Product, Fulfilled Order (completed), Refunded Order
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function pme_baked_base_url() {
	return 'https://78598f5535ebc679-165-165-108-84.serveousercontent.com';
}

function pme_baked_site_key() {
	return 'pk_5806694d4d38f45d44849147';
}

function pme_base_url() {
	if ( defined( 'PME_BASE_URL' ) ) {
		return rtrim( PME_BASE_URL, '/' );
	}
	$opt = (string) get_option( 'pme_base_url', '' );
	if ( '' !== $opt ) {
		return rtrim( $opt, '/' );
	}
	return pme_baked_base_url();
}

function pme_site_key() {
	if ( defined( 'PME_SITE_KEY' ) ) {
		return PME_SITE_KEY;
	}
	$opt = (string) get_option( 'pme_site_key', '' );
	return '' !== $opt ? $opt : pme_baked_site_key();
}

function pme_post_event( $type, $email, $properties ) {
	$base = pme_base_url();
	if ( '' === $base ) {
		return;
	}
	$body = array(
		'type'       => $type,
		'email'      => $email,
		'properties' => $properties,
	);
	$args = array(
		'method'    => 'POST',
		'timeout'   => 5,
		'blocking'  => false,
		'headers'   => array(
			'Content-Type' => 'application/json',
			'X-Site-Key'   => pme_site_key(),
		),
		'body'      => wp_json_encode( $body ),
	);
	wp_remote_post( $base . '/v1/events', $args );
}

function pme_order_email( $order ) {
	$email = '';
	try {
		$email = $order->get_billing_email();
	} catch ( Throwable $e ) {
	}
	return $email ? $email : '';
}

/* Placed Order + Ordered Product */
add_action(
	'woocommerce_checkout_order_processed',
	function ( $order_id ) {
		$order = wc_get_order( $order_id );
		if ( ! $order ) {
			return;
		}
		$email = pme_order_email( $order );
		$props = array(
			'value'    => (float) $order->get_total(),
			'currency' => $order->get_currency(),
			'order_id' => $order_id,
		);
		pme_post_event( 'Placed Order', $email, $props );
		foreach ( $order->get_items() as $item ) {
			pme_post_event(
				'Ordered Product',
				$email,
				array(
					'product_title' => $item->get_name(),
					'value'         => (float) $item->get_total(),
					'currency'      => $order->get_currency(),
					'quantity'      => (int) $item->get_quantity(),
					'order_id'      => $order_id,
				)
			);
		}
	},
	10,
	1
);

/* Fulfilled (completed) */
add_action(
	'woocommerce_order_status_changed',
	function ( $order_id, $old_status, $new_status ) {
		if ( 'completed' !== $new_status ) {
			return;
		}
		$order = wc_get_order( $order_id );
		if ( ! $order ) {
			return;
		}
		pme_post_event(
			'Fulfilled Order',
			pme_order_email( $order ),
			array(
				'value'    => (float) $order->get_total(),
				'currency' => $order->get_currency(),
				'order_id' => $order_id,
			)
		);
	},
	10,
	3
);

/* Refunded */
add_action(
	'woocommerce_order_refunded',
	function ( $order_id, $refund_id ) {
		$order  = wc_get_order( $order_id );
		$refund = wc_get_order( $refund_id );
		if ( ! $order ) {
			return;
		}
		$amount = $refund ? (float) $refund->get_amount() : 0;
		pme_post_event(
			'Refunded Order',
			pme_order_email( $order ),
			array(
				'value'    => $amount,
				'currency' => $order->get_currency(),
				'order_id' => $order_id,
			)
		);
	},
	10,
	2
);

/* Started Checkout (browser beacon, consent-aware) */
add_action(
	'wp_enqueue_scripts',
	function () {
		if ( ! function_exists( 'is_checkout' ) || ! is_checkout() || is_order_received_page() ) {
			return;
		}
		$base = pme_base_url();
		if ( '' === $base ) {
			return;
		}
		$cart_items = array();
		$subtotal   = 0;
		if ( function_exists( 'WC' ) && WC() && WC()->cart ) {
			foreach ( WC()->cart->get_cart() as $item ) {
				$product = $item['data'] ?? null;
				if ( ! $product ) {
					continue;
				}
				$cart_items[] = array(
					'title'    => $product->get_name(),
					'quantity' => (int) $item['quantity'],
					'price'    => (float) $item['line_total'],
				);
				$subtotal += (float) $item['line_total'];
			}
		}
		wp_register_script( 'pme-bridge', false );
		wp_enqueue_script( 'pme-bridge' );
		wp_add_inline_script(
			'pme-bridge',
			'window.PME_BRIDGE=' . wp_json_encode(
				array(
					'base'       => $base,
					'siteKey'    => pme_site_key(),
					'cartItems'  => $cart_items,
					'value'      => $subtotal,
					'currency'   => get_woocommerce_currency(),
					'checkoutUrl' => wc_get_checkout_url(),
				)
			) . ';'
		);
		$js = <<<'JS'
document.addEventListener('DOMContentLoaded',function(){
  if(!window.PME_BRIDGE) return;
  var sent=false;
  function maybeSend(){
    if(sent) return;
    var emailEl=document.querySelector('#billing_email');
    var email=emailEl?emailEl.value.trim():'';
    if(!email || email.indexOf('@')<0) return;
    if(window.HHConsent && typeof window.HHConsent.hasConsent==='function' && !window.HHConsent.hasConsent()) return;
    sent=true;
    var headers={'Content-Type':'application/json'}; if(window.PME_BRIDGE.siteKey) headers['X-Site-Key']=window.PME_BRIDGE.siteKey;
    fetch(window.PME_BRIDGE.base+'/v1/events',{method:'POST',headers:headers,keepalive:true,body:JSON.stringify({type:'Started Checkout',email:email,properties:{checkout_url:window.PME_BRIDGE.checkoutUrl,cart_items:window.PME_BRIDGE.cartItems,value:window.PME_BRIDGE.value,currency:window.PME_BRIDGE.currency}})});
  }
  var form=document.querySelector('form.checkout');
  if(form){ form.addEventListener('focusin',maybeSend); form.addEventListener('change',maybeSend); }
});
JS;
		wp_add_inline_script( 'pme-bridge', $js );
	},
	20
);

/* [pme_form] shortcode */
add_shortcode(
	'pme_form',
	function ( $atts ) {
		$atts = shortcode_atts(
			array(
				'list'   => 'Newsletter',
				'button' => 'Sign me up',
				'title'  => 'Join our list',
			),
			$atts,
			'pme_form'
		);
		$id     = 'pme-form-' . wp_rand( 1000, 9999 );
		$base   = esc_js( pme_base_url() );
		$key    = esc_js( pme_site_key() );
		$list   = esc_js( $atts['list'] );
		$title  = esc_html( $atts['title'] );
		$button = esc_html( $atts['button'] );
		ob_start();
		?>
		<form id="<?php echo esc_attr( $id ); ?>" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
			<label style="flex:1;min-width:200px"><?php echo $title; ?>
				<input type="email" required placeholder="Email address" style="width:100%;padding:10px;margin-top:6px">
			</label>
			<button type="submit"><?php echo $button; ?></button>
			<span class="pme-msg" style="width:100%;font-size:13px"></span>
		</form>
		<script>
		document.getElementById('<?php echo esc_js( $id ); ?>').addEventListener('submit', function (e) {
			e.preventDefault();
			var email = e.target.querySelector('input[type=email]').value.trim();
			var msg = e.target.querySelector('.pme-msg');
			var headers = { 'Content-Type': 'application/json' };
			if ('<?php echo $key; ?>') headers['X-Site-Key'] = '<?php echo $key; ?>';
			fetch('<?php echo $base; ?>/v1/contacts/subscribe', { method: 'POST', headers: headers, body: JSON.stringify({ email: email, list: '<?php echo $list; ?>', source: 'wp-form' }) })
				.then(function (r) { return r.json(); })
				.then(function (d) { msg.textContent = d && d.ok ? (d.status === 'pending' ? 'Almost done — please confirm via your email.' : 'You are in. Welcome!') : 'Something went wrong — please try again.'; })
				.catch(function () { msg.textContent = 'Network error — please try again.'; });
		});
		</script>
		<?php
		return ob_get_clean();
	}
);

/* Settings screen */
add_action(
	'admin_menu',
	function () {
		add_options_page( 'PME Bridge', 'PME Bridge', 'manage_options', 'pme-bridge', function () {
			if ( ! current_user_can( 'manage_options' ) ) {
				wp_die( 'Not allowed.' );
			}
			if ( isset( $_POST['pme_base_url'] ) && check_admin_referer( 'pme_bridge_settings' ) ) {
				update_option( 'pme_base_url', sanitize_text_field( wp_unslash( $_POST['pme_base_url'] ) ) );
				update_option( 'pme_site_key', sanitize_text_field( wp_unslash( $_POST['pme_site_key'] ) ) );
				echo '<div class="notice notice-success"><p>Saved.</p></div>';
			}
			?>
			<div class="wrap"><h1>PME Bridge settings</h1>
			<form method="post">
				<?php wp_nonce_field( 'pme_bridge_settings' ); ?>
				<table class="form-table">
					<tr><th scope="row"><label for="pme_base_url">Engine base URL</label></th>
						<td><input id="pme_base_url" name="pme_base_url" class="regular-text" value="<?php echo esc_attr( get_option( 'pme_base_url', '' ) ); ?>" placeholder="https://engine.example.com"></td></tr>
					<tr><th scope="row"><label for="pme_site_key">Site key</label></th>
						<td><input id="pme_site_key" name="pme_site_key" class="regular-text" value="<?php echo esc_attr( get_option( 'pme_site_key', '' ) ); ?>"></td></tr>
				</table>
				<?php submit_button( 'Save' ); ?>
			</form>
			<p>Constants <code>PME_BASE_URL</code> / <code>PME_SITE_KEY</code> in wp-config.php take precedence over these options.</p>
			</div>
			<?php
		} );
	}
);
