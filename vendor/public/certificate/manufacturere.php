<style>
table{
	border-collapse: collapse !important;
}
.table__head, table td{
  padding: 25px !important;
  text-align: center !important;
}
</style>



<!-- BEGIN: Content-->
<div class="app-content content eoi_list">
    <div class="content-overlay"></div>
    <div class="content-wrapper">
        
        <div class="content-body">
            <section id="headers">
                <div class="row">
                    <div class="col-12">
                        <div class="card">
                            <div class="card-content">
                                <div class="card-body card-dashboard">
                                    <div class="table-responsive eoi-list-tb">
                                        <table border="1" class="table-striped table-hover table-bordered table dataex-html5-selectors">
										<!-- dataex-html5-selectors .. zero-configuration -->
                                            <thead>
                                                <tr>
                                                    <th class="table__head">#</th>
                                                    <th class="table__head">Image</th>
                                                    <th class="table__head">Manufacturer Id</th>
                                                    <th class="table__head">Name</th>
                                                    <th class="table__head">Initial</th>
                                                    
                                                </tr>
                                            </thead>
                                            <tbody>
                                               
                                                        @display_data@
                                                   
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <!--/ Complex headers table -->

            

        </div>
    </div>
</div>
<!-- END: Content-->


