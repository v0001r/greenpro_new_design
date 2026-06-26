<?php
if (!defined('BASEPATH')) exit('No direct script access allowed');

if (!function_exists('preview_certificate_utility')) {
    function preview_certificate_utility($product_id,$product_plant_db_id) {
        $CI =& get_instance();
		
        // Fetch products and related data
        $CI->load->model('common_model');
        $selected_columns = 'products.*, manufacturers.manufacturer_name,categories.category_name, states.name as state_name, product_plants.city, product_plants.additional_plant_info, product_plants.product_plant_id';
		$offline_selected_columns = 'products.*, manufacturers.manufacturer_name,categories.category_name';
        $join_condition_array = array(
            'manufacturers' => 'manufacturers.manufacturer_id = products.manufacturer_id',
            'product_plants' => 'products.product_id = product_plants.product_id',
			'categories' => 'products.category_id = categories.category_id',
            'states' => 'product_plants.state = states.id'
        );

		$offline_join_condition_array = array(
            'manufacturers' => 'manufacturers.manufacturer_id = products.manufacturer_id',
			'categories' => 'products.category_id = categories.category_id',
			
        );
		
        $condition = array("product_status" => 2, 'products.eoi_no' => $product_id, 'product_plants.product_plant_id' =>$product_plant_db_id);
		$condition2 = array("product_status" => 2, 'products.eoi_no' => $product_id);
        $certified_products = $CI->common_model->get_table_data_with_condition_and_joins(
            'products',
            $selected_columns,
            'inner',
            $join_condition_array,
            $condition,
            "eoi_no",
            "ASC",
            "100",
            'products.product_id'
        );
    
        if (empty($certified_products)) {
			$offline_certified_products = $CI->common_model->get_table_data_with_condition_and_joins(
				'products',
				$offline_selected_columns,
				'inner',
				$offline_join_condition_array,
				$condition2,
				"eoi_no",
				"ASC",
				"100",
				'products.product_id'
			);
		
			if (empty($offline_certified_products)) {
				echo "<h3>No Certified Product Found</h3>";
				return;
			} else {
				$certified_products = $offline_certified_products; 
			}
		}

        $product = $certified_products[0];
		
        // var_dump($certified_products); die;

        $CI->load->library('notifications');
        $template = $CI->notifications->reading_file_content("./certificate/certificateNew.php");

		// $url = base_url("ecolabelled-products/preview_certificate/" . $product_id . "?product_plant_id=" . $product_plant_db_id);
		// $url_string=[" ",'/',"-"];
		// $url_replace=[" ",'/',"_"];
		// $seo_friendly_category_name = strtolower(str_replace(" ", "-", str_replace("-", "_", $product['category_name'])));
		// $seo_friendly_manufacturer_name = strtolower(str_replace(" ", "-", str_replace("-", "_", $product['manufacturer_name'])));
		// $seo_friendly_product_name = strtolower(str_replace([" ",'/'], ["-",' or '], str_replace("-", "_", $product['product_name'])));
		// $url = base_url() . "ecolabelled-products/details/" . $seo_friendly_category_name . "/" . $seo_friendly_manufacturer_name . "/" . $seo_friendly_product_name . "/" . urlencode(base64_encode($product['product_id']));


		// $full_url = $url;
		// $CI->load->library('Qrlib'); 
		// ob_start(); 
		// QRcode::png($full_url, null, QR_ECLEVEL_L, 10); 
		// $qr_code_image = 'data:image/png;base64,' . base64_encode(ob_get_contents()); 
		// ob_end_clean(); 

			

        // Replace placeholders with actual values
        // $search_pattern = ["@PRODUCT_NAME@", "@EOI_NO@", "@MANUFACTURER_NAME@", "@ADDITIONAL_PLANT_INFO@", "@CITY_NAME@", "@STATE_NAME@", "@VALID_DATE@", "@BASE_URL@", "@CERTIFIED_DATE@", "@QR_CODE_IMAGE@", "@CATEGORY_NAME@", "@MANUFACTURER_NAME@", "@","@CITY_NAME@", "@STATE_NAME@", "@VALID_DATE@", "@BASE_URL@"];
        $search_pattern = ["@PRODUCT_NAME@", "@EOI_NO@",  "@MANUFACTURER_NAME@", "@ADDITIONAL_PLANT_INFO@", "@CITY_NAME@", "@STATE_NAME@", "@VALID_DATE@", "@BASE_URL@", "@QR_CODE_URL@"];
		$replace = [
            ucfirst($product['product_name']),
            $product['eoi_no'],
            $product['manufacturer_name'],
			!empty($product['additional_plant_info']) ? " at ".$product['additional_plant_info'] : "",
            !empty($product['city']) ? $product['city'] : "",
            !empty($product['state_name']) ? $product['state_name'] : "",
            $product['validtill_date'] == ""
                ? 'December ' . date("Y", strtotime('+2 years', strtotime($product['certified_date'])))
                : 'December ' . date("Y", strtotime($product['validtill_date'])),
            base_url()
        ];

        // Replace placeholders in the HTML template
        $html_content = str_replace($search_pattern, $replace, $template);
        
        // $html_content = '<!DOCTYPE html>
        //         <html lang="en">
        //         <head>
        //             <meta charset="UTF-8" />
        //             <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        //             <style>
        //             @page {
        //                 /* width: 1050px;
        //                 height: 788px; */
        //                 margin: 0px;
        //                 padding: 0px;
        //                 /* size: A4 landscape; */
        //             }

        //             body {
        //                 width: 1050px;
        //                 height: 788px;
        //                 margin: 0px;
        //                 padding: 0px;
        //                 font-family: Calibri, sans-serif;
        //                 /* background-image: url("https://ciigreenpro.com/certificate/cert-bg2.jpg"); */
        //                 background-image: url("./certificate/cert-bg2.jpg");
        //                 background-repeat: no-repeat;
        //                 /* background-position: center center;
        //                 background-repeat: no-repeat;
        //                 background-size: fill; */
        //             }
        //             @media print {
        //                 * {
        //                 /* width: 1050px;
        //                 height: 788px; */
        //                 /* background-size: cover; */
        //                 font-family: \'Calibri\', sans-serif;
        //                 }
        //             }
        //             </style>
        //         </head>
        //         <body>

        //             <div style="position: relative;top: 268px;text-align: center;padding-left: 0px;padding-right: 0px;max-width: 648px;margin-left: auto;margin-right: auto;">
        //                 <h3 style="margin-bottom: 0px !important;font-size: 18pt !important;color: black !important;font-family: Calibri, sans-serif !important;margin-top: 0px !important;margin-top: 35px !important;margin-bottom: 15px !important;"> Galvanized Steel </h3>

        //                 <h5 style="font-size: 15pt !important;color: black;font-family: Calibri, sans-serif !important;font-weight:400 !important;margin: 0px !important;margin-bottom: 10px !important;">(GPAMNS281001)</h5>

        //                 <p style="font-size: 13pt !important;text-align: center !important;font-family: Calibri, sans-serif !important;font-style: italic !important;margin-top: 0px !important;margin-bottom: 0px !important;line-height: 1.8 !important;">Manufactured by Arcelor Mittal Nippon Steel India Ltd  at Maharashtra,  Maharashtra meets ​the requirements of GreenPro Ecolabel and qualifies as Green Product.<br/>​This certification is valid till <b>December 2025</b></p>
        //             </div>
        //         </body>
        //         </html>
        //         ';
        
        
        

		$CI->load->library('pdf');
        // $paper_size = array(0,0,787,590);
        // $CI->pdf->set_paper($paper_size);
        $CI->pdf->loadHtml($html_content);
        $CI->pdf->render();
        $CI->pdf->stream("GPAMNS281001.pdf",array("Attachment" => 0));
    }
}
