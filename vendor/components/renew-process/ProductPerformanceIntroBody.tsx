import { PRODUCT_PERFORMANCE_PARAMETER_ROWS } from '@/lib/productPerformanceIntroContent';

export function ProductPerformanceIntroBody() {
  return (
    <div className="space-y-6 text-gray-700">
      <div className="space-y-3">
        <div className="font-semibold">Intent:</div>
        <div>
          To enhance the performance of the product during its use thereby leading to environmental benefits
        </div>

        <div className="mt-4 font-semibold">Compliance Options</div>
        <div>
          Carry out the testing of the product for the specified performance parameters as per the product specific
          GreenPro standard and produce the test certificates.
        </div>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            The tests can be carried out in any of the laboratories accredited by National Accreditation Board for
            Testing and Calibration (NABL) as per the specified standards for testing or an equivalent internationally
            accepted standard.
          </li>
          <li>
            If the product testing has been already carried out in an NABL accredited laboratory owned by the product
            manufacturer within last one year, the product manufacturer has to submit the details of test procedures
            and methodology for verification.
          </li>
          <li>
            If the relevant testing facility is not available in India, the product can be tested in a foreign
            laboratory which is recognized by an international accreditation agency or their local government.
          </li>
          <li>
            If the product has already adopted any other internationally recognized Type I Ecolabel and tested relevant
            performance parameters, the testing need not be repeated again. The manufacturer has to produce the details
            of validity of the Ecolabel and the test certificates of performance parameters.
          </li>
        </ul>

        <div className="mt-4 font-semibold">Award of Points</div>
        <div>
          Credit points allotted for product performance will vary depending upon the product category.
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm text-gray-700">
          Performance parameters of some product categories are as below,
        </p>
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="w-16 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                  S. NO
                </th>
                <th className="w-1/4 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                  Product Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                  Product Performance Parameters
                </th>
              </tr>
            </thead>
            <tbody>
              {PRODUCT_PERFORMANCE_PARAMETER_ROWS.map((row) => (
                <tr key={`pp-param-${row.sNo}`} className="border-b border-gray-100">
                  <td className="px-4 py-3 text-gray-700">{row.sNo}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{row.category}</td>
                  <td className="px-4 py-3 text-gray-700">{row.parameter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500">
          Refer the respective product category specific GreenPro standard for further details and allocation of credit
          points.
        </p>
      </div>
    </div>
  );
}
