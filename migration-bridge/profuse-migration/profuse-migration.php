<?php
/**
 * Plugin Name: Profuse Migration Bridge
 * Description: Read-only export of WooCommerce orders/customers/coupons and affiliate tables for the headless CMS migration. Admin-only.
 * Version:     1.0.0
 * Author:      happyhunterdigital
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'admin_menu', function () {
	add_menu_page(
		'Profuse Migration',
		'Profuse Migration',
		'manage_options',
		'profuse-migration',
		'pmb_render_export_page',
		'dashicons-database-export',
		80
	);
} );

function pmb_render_export_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( 'Forbidden', 403 );
	}

	if ( isset( $_GET['download'] ) && 'json' === $_GET['download'] ) {
		@set_time_limit( 600 );
		@ini_set( 'memory_limit', '1024M' );
		$payload = pmb_build_export();
		nocache_headers();
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename=profuse-export-' . gmdate( 'Ymd-His' ) . '.json' );
		echo wp_json_encode( $payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		exit;
	}

	echo '<div class="wrap"><h1>Profuse Migration Bridge</h1>';
	echo '<p>Read-only export of orders, customers, coupons, users and affiliate tables. Nothing is modified.</p>';
	echo '<p><a class="button button-primary" href="' . esc_url( admin_url( 'admin.php?page=profuse-migration&download=json' ) ) . '">Download JSON export</a></p>';
	echo '</div>';
}

function pmb_user_row( $user ) {
	return array(
		'id'            => (int) $user->ID,
		'email'         => $user->user_email,
		'login'         => $user->user_login,
		'displayName'   => $user->display_name,
		'firstName'     => get_user_meta( $user->ID, 'first_name', true ),
		'lastName'      => get_user_meta( $user->ID, 'last_name', true ),
		'phone'         => get_user_meta( $user->ID, 'billing_phone', true ),
		'roles'         => array_values( (array) $user->roles ),
		'registered'    => $user->user_registered,
		'billing'       => array(
			'company'   => get_user_meta( $user->ID, 'billing_company', true ),
			'address1'  => get_user_meta( $user->ID, 'billing_address_1', true ),
			'address2'  => get_user_meta( $user->ID, 'billing_address_2', true ),
			'city'      => get_user_meta( $user->ID, 'billing_city', true ),
			'state'     => get_user_meta( $user->ID, 'billing_state', true ),
			'postcode'  => get_user_meta( $user->ID, 'billing_postcode', true ),
			'country'   => get_user_meta( $user->ID, 'billing_country', true ),
		),
	);
}

function pmb_build_export() {
	global $wpdb;

	$out = array(
		'generatedAt' => gmdate( 'c' ),
		'siteUrl'     => home_url(),
		'counts'      => array(),
		'orders'      => array(),
		'customers'   => array(),
		'coupons'     => array(),
		'affiliate'   => array( 'tables' => array(), 'options' => array() ),
	);

	// ─── Orders ──────────────────────────────────────────────────────────────
	if ( function_exists( 'wc_get_orders' ) ) {
		$orders = wc_get_orders( array( 'limit' => -1, 'orderby' => 'date', 'order' => 'ASC' ) );
		$out['counts']['orders'] = count( $orders );
		foreach ( $orders as $order ) {
			$items = array();
			foreach ( $order->get_items() as $item_id => $item ) {
				$product = $item->get_product();
				$items[] = array(
					'name'        => $item->get_name(),
					'productId'   => (int) $item->get_product_id(),
					'variationId' => (int) $item->get_variation_id(),
					'sku'         => $product ? $product->get_sku() : '',
					'qty'         => (int) $item->get_quantity(),
					'total'       => (float) $item->get_total(),
				);
			}
			$out['orders'][] = array(
				'id'             => (int) $order->get_id(),
				'number'         => $order->get_order_number(),
				'status'         => $order->get_status(),
				'total'          => (float) $order->get_total(),
				'subtotal'       => (float) $order->get_subtotal(),
				'shipping'       => (float) $order->get_shipping_total(),
				'tax'            => (float) $order->get_total_tax(),
				'discount'       => (float) $order->get_discount_total(),
				'currency'       => $order->get_currency(),
				'paymentMethod'  => $order->get_payment_method_title(),
				'createdAt'      => $order->get_date_created() ? $order->get_date_created()->date( 'c' ) : '',
				'customerId'     => (int) $order->get_customer_id(),
				'customerEmail'  => $order->get_billing_email(),
				'customerName'   => trim( $order->get_billing_first_name() . ' ' . $order->get_billing_last_name() ),
				'customerPhone'  => $order->get_billing_phone(),
				'billingAddress' => trim( $order->get_billing_address_1() . ' ' . $order->get_billing_address_2() ),
				'billingCity'    => $order->get_billing_city(),
				'billingState'   => $order->get_billing_state(),
				'billingPostcode'=> $order->get_billing_postcode(),
				'couponCodes'    => $order->get_coupon_codes(),
				'items'          => $items,
			);
		}
	}

	// ─── Customers / users ───────────────────────────────────────────────────
	$users = get_users( array( 'number' => -1, 'fields' => 'all' ) );
	$out['counts']['customers'] = count( $users );
	foreach ( $users as $user ) {
		$out['customers'][] = pmb_user_row( $user );
	}

	// ─── Coupons ─────────────────────────────────────────────────────────────
	if ( function_exists( 'wc_get_coupons' ) ) {
		$coupons = wc_get_coupons( array( 'limit' => -1 ) );
		$out['counts']['coupons'] = count( $coupons );
		foreach ( $coupons as $coupon ) {
			$out['coupons'][] = array(
				'id'             => (int) $coupon->get_id(),
				'code'           => $coupon->get_code(),
				'type'           => $coupon->get_discount_type(),
				'amount'         => (float) $coupon->get_amount(),
				'usageCount'     => (int) $coupon->get_usage_count(),
				'usageLimit'     => $coupon->get_usage_limit(),
				'dateExpires'    => $coupon->get_date_expires() ? $coupon->get_date_expires()->date( 'c' ) : '',
				'minimumAmount'  => (float) $coupon->get_minimum_amount(),
				'description'    => $coupon->get_description(),
			);
		}
	}

	// ─── Affiliate tables (Indeed Affiliate Pro and friends) ─────────────────
	$tables = $wpdb->get_col( 'SHOW TABLES' );
	$targets = array_values(
		array_filter(
			$tables,
			function ( $table ) {
				return (bool) preg_match( '/(uap_|affiliate|referral|commission|payout)/i', $table );
			}
		)
	);

	foreach ( $targets as $table ) {
		$safe = str_replace( '`', '', $table );
		$count = (int) $wpdb->get_var( "SELECT COUNT(*) FROM `{$safe}`" );
		$rows  = $wpdb->get_results( "SELECT * FROM `{$safe}` LIMIT 5000", ARRAY_A );
		$out['affiliate']['tables'][ $table ] = array(
			'count'    => $count,
			'exported' => is_array( $rows ) ? count( $rows ) : 0,
			'rows'     => is_array( $rows ) ? $rows : array(),
		);
	}

	$optionRows = $wpdb->get_results(
		"SELECT option_name, option_value FROM {$wpdb->options} WHERE option_name LIKE 'uap_%' OR option_name LIKE '%affiliate%' LIMIT 500",
		ARRAY_A
	);
	foreach ( (array) $optionRows as $row ) {
		$out['affiliate']['options'][ $row['option_name'] ] = $row['option_value'];
	}

	return $out;
}
