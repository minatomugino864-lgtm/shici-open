#!/usr/bin/env ruby
require "fileutils"
require "xcodeproj"

root = File.expand_path(__dir__)
project_path = File.join(root, "ShiciOpen.xcodeproj")
FileUtils.rm_rf(project_path)
project = Xcodeproj::Project.new(project_path)

target = project.new_target(:application, "ShiciOpen", :ios, "17.0")
target.build_configurations.each do |config|
  config.build_settings.merge!(
    "PRODUCT_BUNDLE_IDENTIFIER" => "org.shici.open",
    "PRODUCT_NAME" => "ShiciOpen",
    "MARKETING_VERSION" => "0.1.0",
    "CURRENT_PROJECT_VERSION" => "1",
    "SWIFT_VERSION" => "6.0",
    "IPHONEOS_DEPLOYMENT_TARGET" => "17.0",
    "CODE_SIGN_STYLE" => "Automatic",
    "INFOPLIST_FILE" => "ShiciOpen/Resources/Info.plist",
    "ASSETCATALOG_COMPILER_APPICON_NAME" => "AppIcon",
    "TARGETED_DEVICE_FAMILY" => "1,2",
    "SUPPORTS_MACCATALYST" => "NO",
    "ENABLE_USER_SCRIPT_SANDBOXING" => "YES"
  )
end

source_group = project.main_group.new_group("ShiciOpen", "ShiciOpen")
%w[App Features].each do |directory|
  group = source_group.new_group(directory, directory)
  Dir.glob(File.join(root, "ShiciOpen", directory, "*.swift")).sort.each do |file|
    reference = group.new_file(File.basename(file))
    target.add_file_references([reference])
  end
end

resources_group = source_group.new_group("Resources", "Resources")
resources_group.new_file("open-starter.wordlist.json").tap do |file|
  target.resources_build_phase.add_file_reference(file)
end
resources_group.new_file("open-starter.dictionary.json").tap do |file|
  target.resources_build_phase.add_file_reference(file)
end

fonts_group = resources_group.new_group("Fonts", "Fonts")
%w[Mali-SemiBold.ttf OFL-Mali.txt OFL-ZCOOLKuaiLe.txt ZCOOLKuaiLe-Regular.ttf].each do |font|
  fonts_group.new_file(font).tap do |file|
    target.resources_build_phase.add_file_reference(file)
  end
end

resources_group.new_file("Assets.xcassets").tap do |file|
  target.resources_build_phase.add_file_reference(file)
end
resources_group.new_file("Info.plist")

package = project.new(Xcodeproj::Project::Object::XCLocalSwiftPackageReference)
package.relative_path = "ShiciCore"
project.root_object.package_references << package

product = project.new(Xcodeproj::Project::Object::XCSwiftPackageProductDependency)
product.package = package
product.product_name = "ShiciCore"
target.package_product_dependencies << product

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.set_launch_target(target)
scheme.save_as(project_path, "ShiciOpen", true)
project.save

puts "Generated #{project_path}"
