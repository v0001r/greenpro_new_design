<!-- BEGIN: Content-->
<div class="app-content content">
    <div class="content-overlay"></div>
    <div class="content-wrapper">
        <div class="content-header row">
            <div class="content-header-left col-12 mb-2 mt-1">
                <div class="row breadcrumbs-top">
                    <div class="col-12">
                        <h5 class="content-header-title float-left pr-1 mb-0">Certificate Correction</h5>
                        <div class="breadcrumb-wrapper col-12">
                            <ol class="breadcrumb p-0 mb-0">
                                <li class="breadcrumb-item"><a href="<?php echo base_url('admin/dashboard'); ?>"><i class="bx bx-home-alt"></i></a>
                                </li>
                                <li class="breadcrumb-item">Products
                                </li>
                                <li class="breadcrumb-item active gp-green">Certificate Correction
                                </li>
                            </ol>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class="content-body">
            <?php if (!empty($this->session->flashdata('msg_error'))){ ?>
            <div class="alert alert-danger alert-dismissible mb-2" role="alert">
                <button type="button" class="close" data-dismiss="alert" aria-label="Close">
                    <span aria-hidden="true">×</span>
                </button>
                <div class="d-flex align-items-center">
                    <i class="bx bx-error"></i>
                    <span><?php echo $this->session->flashdata('msg_error'); ?></span>
                </div>
            </div>
            <?php } ?>
            <?php if (!empty($this->session->flashdata('msg_success'))){ ?>
            <div class="alert alert-success alert-dismissible mb-2" role="alert">
                <button type="button" class="close" data-dismiss="alert" aria-label="Close">
                    <span aria-hidden="true">×</span>
                </button>
                <div class="d-flex align-items-center">
                    <i class="bx bx-like"></i>
                    <span><?php echo $this->session->flashdata('msg_success'); ?></span>
                </div>
            </div>
            <?php } ?>
            <!-- Basic Vertical form layout section start -->
            <!-- <section id="basic-vertical-layouts">
                <div class="row match-height container-fluid">
                    <div class="col-12">
                        <div class="card">
                            <div class="card-content">
                                <div class="card-body">
                                    <form class="form form-vertical" novalidate action="<?php echo base_url(); ?>admin/products/certificateCorrection" method="post">
                                        <div class="form-body">
                                            <div class="row">
                                                <div class="col-md-12 col-12">
                                                    <div class="form-group">
                                                        <label for="eoi-vertical">EOI No</label>
                                                        <div class="controls input-group input-group-merge">
                                                            <input type="text" id="eoi-vertical" data-validation-required-message="This field is required" required class="form-control" name="eoi" value="" placeholder="EOI No">
                                                            <span class="message-actions input-group-text" id="search-eoi" onClick="#">
                                                                <i class="bx bx-search cursor-pointer"></i>
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="col-md-12 col-12">
                                                    <div class="form-group">
                                                        <label for="new-eoi-vertical">New EOI No</label>
                                                        <div class="controls">
                                                            <input type="text" id="new-eoi-vertical" data-validation-required-message="This field is required" required class="form-control" name="neweoi" value="" placeholder="New EOI No">
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="col-md-12 col-12">
                                                    <div class="form-group">
                                                        <label for="product-vertical">Product Name</label>
                                                        <div class="controls">
                                                            <input type="text" id="product-vertical" data-validation-required-message="This field is required" required class="form-control" name="product" value="" placeholder="Product Name">
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="col-md-12 col-12">
                                                    <div class="form-group">
                                                        <label for="manufacturer-vertical">Manufacturer</label>
                                                        <div class="controls">
                                                            <select class="form-control" id="manufacturer-vertical" name="manufacturer" data-validation-required-message="This field is required" required>
                                                                <option value="">Select</option>
                                                                <?php
                                                                if (count($manufacturers) > 0) {
                                                                    foreach ($manufacturers as $manufacturer) {
                                                                        echo '<option value="' . $manufacturer['manufacturer_id'] . '">' . ucwords($manufacturer['manufacturer_name']) . '</option>';
                                                                    }
                                                                }
                                                                ?>
                                                            </select>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="col-md-12 col-12">
                                                    <div class="form-group">
                                                        <label for="city-vertical">City</label>
                                                        <div class="controls">
                                                            <input type="text" id="city-vertical" data-validation-required-message="This field is required" required class="form-control" name="city" value="" placeholder="City">
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="col-md-12 col-12">
                                                    <div class="form-group">
                                                        <label for="state-vertical">State</label>
                                                        <div class="controls">
                                                            <select class="form-control" id="state-vertical" name="state" data-validation-required-message="This field is required" required>
                                                                <option value="">Select</option>
                                                                <?php
                                                                if (count($states) > 0) {
                                                                    foreach ($states as $state) {
                                                                        echo '<option value="' . $state['id'] . '">' . ucwords($state['name']) . '</option>';
                                                                    }
                                                                }
                                                                ?>
                                                            </select>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="col-md-12 col-12">
                                                    <div class="form-group">
                                                        <label for="valid-date-vertical">Valid Date</label>
                                                        <div class="controls">
                                                            <input type="date" id="valid-date-vertical" data-validation-required-message="This field is required" required class="form-control" name="valid_date" value="" placeholder="">
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="col-12 d-flex justify-content-end">
                                                    <button type="submit" class="btn btn-gp-green text-white mr-1 mb-1" id="update-btn">Update</button>
                                                </div>
                                            </div>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section> -->
			<section id="basic-vertical-layouts">
				<div class="row container-fluid">
					<div class="col-12">
						<div class="card">
							<div class="card-body">

								<form class="form"
									action="<?= base_url(); ?>admin/products/certificateCorrection"
									method="post" novalidate>

									<!-- ================= PRODUCT DETAILS ================= -->
									<div class="row">

										<div class="col-md-6 col-12">
											<div class="form-group">
												<label>EOI No</label>
												<div class="input-group input-group-merge">
													<input type="text" id="eoi-vertical"
														class="form-control" name="eoi" maxlength="15" required>
													<span class="input-group-text cursor-pointer" id="search-eoi">
														<i class="bx bx-search"></i>
													</span>
												</div>
											</div>
										</div>

										<div class="col-md-6 col-12">
											<div class="form-group">
												<label>New EOI No</label>
												<input type="text" id="new-eoi-vertical"
													class="form-control" name="neweoi" maxlength="15" required>
											</div>
										</div>

										<div class="col-md-6 col-12">
											<div class="form-group">
												<label>Product Name</label>
												<input type="text" id="product-vertical"
													class="form-control" name="product" required>
											</div>
										</div>

										<div class="col-md-6 col-12">
											<div class="form-group">
												<label>Manufacturer</label>
												<select class="form-control"
														id="manufacturer-vertical"
														name="manufacturer" required>
													<option value="">Select</option>
													<?php foreach ($manufacturers as $manufacturer): ?>
														<option value="<?= $manufacturer['manufacturer_id']; ?>">
															<?= ucwords($manufacturer['manufacturer_name']); ?>
														</option>
													<?php endforeach; ?>
												</select>
											</div>
										</div>

										<div class="col-md-6 col-12">
											<div class="form-group">
												<label>Valid Date</label>
												<input type="date" id="valid-date-vertical"
													class="form-control" name="valid_date" required>
											</div>
										</div>

									</div>

									<!-- ================= PLANT DETAILS ================= -->
									<hr>
									<h6 class="mb-2 text-primary">Plant Details</h6>

									<div id="plant-container"></div>

									<!-- ================= SUBMIT ================= -->
									<div class="row mt-2">
										<div class="col-12 text-center">
											<button type="submit"
													class="btn btn-gp-green text-white px-3"
													id="update-btn">
												Update
											</button>
										</div>
									</div>

								</form>

							</div>
						</div>
					</div>
				</div>
			</section>

            <!-- // Basic Vertical form layout section end -->
        </div>
    </div>
</div>
<!-- END: Content-->
 <script>
    $(document).ready(function() {
        $('#eoi-vertical').on('blur', function() {
            var eoi_no = $(this).val();
            if (eoi_no != '') {
                $.ajax({
                    url: '<?php echo base_url(); ?>admin/products/certDetailsByEoiNo/' + eoi_no,
                    type: 'GET',
                    dataType: 'json',
                    // success: function(data) {
                    //     if (data != null) {
                    //         // enable update button
                    //         $('#update-btn').prop('disabled', false);

                    //         $('#new-eoi-vertical').val(eoi_no);
                    //         $('#product-vertical').val(data.product_name);
                    //         $('#manufacturer-vertical').val(data.manufacturer_id);
                    //         $('#state-vertical').val(data.state);
                    //         $('#city-vertical').val(data.city);
                    //         $('#valid-date-vertical').val(data.validtill_date);
                    //     } else {
                    //         // disable update button
                    //         $('#update-btn').prop('disabled', true);

                    //         // clear all fields
                    //         $('#new-eoi-vertical').val('');
                    //         $('#product-vertical').val('');
                    //         $('#manufacturer-vertical').val('');
                    //         $('#state-vertical').val('');
                    //         $('#city-vertical').val('');
                    //         $('#valid-date-vertical').val('');

                    //         swal({
                    //             title: "Error",
                    //             text: "EOI number not found!",
                    //             type: "error",
                    //         });
                    //     }
                    // }
					success: function (data) {
						console.log(data);
						if (!data) return;

						// Product fields
						$('#new-eoi-vertical').val(eoi_no);
						$('#product-vertical').val(data.product_name);
                        $('#manufacturer-vertical option').each(function () {
                            if ($(this).val() == data.manufacturer_id) {
                                $(this).prop('selected', true);
                            }
                        });
						$('#valid-date-vertical').val(data.validtill_date);

						// Clear previous plants
						$('#plant-container').html('');

						// Loop plants
						if (data.plants && data.plants.length > 0) {
							data.plants.forEach(function (plant, index) {

								let plantRow = `
									<div class="plant-row mb-3">

										<input type="hidden"
											name="plants[${index}][product_plant_id]"
											value="${plant.product_plant_id}">

										<div class="row">

											<!-- State -->
											<div class="col-md-4 col-12">
												<div class="form-group">
													<label>State</label>
													<select class="form-control"
															name="plants[${index}][state]"
															required>
														${getStateOptions(plant.state)}
													</select>
												</div>
											</div>

											<!-- City -->
											<div class="col-md-4 col-12">
												<div class="form-group">
													<label>City</label>
													<input type="text"
														class="form-control"
														name="plants[${index}][city]"
														value="${plant.city}"
														placeholder="City"
														required>
												</div>
											</div>

											<!-- Additional Info -->
											<div class="col-md-4 col-12">
												<div class="form-group">
													<label>Additional Plant Info</label>
													<input type="text"
														class="form-control"
														name="plants[${index}][additional_plant_info]"
														value="${plant.additional_plant_info ?? ''}"
														placeholder="Additional Info">
												</div>
											</div>

										</div>
									</div>
								`;

								$('#plant-container').append(plantRow);
								// After appending all plant rows
								$('#plant-container input, #plant-container select').attr('required', true);

							});
						}
					}


                });
            }
        });
    });
	function getStateOptions(selectedId) {
		let states = <?= json_encode($states); ?>;
		let options = '<option value="">Select State</option>';

		states.forEach(function (state) {
			let selected = state.id == selectedId ? 'selected' : '';
			options += `<option value="${state.id}" ${selected}>${state.name}</option>`;
		});

		return options;
	}

	function validatePlantDetails() {
		const plantRows = document.querySelectorAll('#plant-container .plant-row');
		console.log(plantRows);
		for (let i = 0; i < plantRows.length; i++) {
			let row = plantRows[i];

			let state = row.querySelector('select[name^="plants"][name$="[state]"]');
			let city = row.querySelector('input[name^="plants"][name$="[city]"]');
			let info = row.querySelector('input[name^="plants"][name$="[additional_plant_info]"]');

			// Validate Required Fields
			if (!state || state.value.trim() === "") {
				alert(`Plant ${i + 1}: State is required`);
				state.focus();
				return false;
			}

			if (!city || city.value.trim() === "") {
				alert(`Plant ${i + 1}: City is required`);
				city.focus();
				return false;
			}

			// Optional but validate if exists
			if (info && info.value.trim() === "") {
				alert(`Plant ${i + 1}: Additional info cannot be empty`);
				info.focus();
				return false;
			}
		}

		return true; // All plants validated
	}



	$('input[required], select[required]').each(function () {
		$(this).attr('required', true);
	});

	$('form').on('submit', function (e) {
		if (!validatePlantDetails()) {
			e.preventDefault();
			return false;
		}
	});
 </script>
